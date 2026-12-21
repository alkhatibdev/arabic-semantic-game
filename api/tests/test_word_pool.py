"""Tests for the word pool (app/services/word_pool.py) and the daily draw."""

import json
import random
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

import pytest

from app.services.challenge_service import MAX_REPEAT_GAP_DAYS, ChallengeService, pick_word
from app.services.word_pool import (
    PoolEntry,
    PoolError,
    entry_errors,
    format_pool,
    hint_reveals_word,
    load_pool,
    parse_pool,
    validate_pool,
)

API_ROOT = Path(__file__).parent.parent
SHIPPED_POOL = API_ROOT / "data" / "word-pool.json"
DAY = date(2026, 6, 1)


def write(tmp_path, payload) -> Path:
    path = tmp_path / "pool.json"
    text = payload if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False)
    path.write_text(text, encoding="utf-8")
    return path


# ---- The shipped pool


def test_shipped_pool_is_valid_and_canonical():
    """Every pull request that touches the pool runs this."""
    text = SHIPPED_POOL.read_text(encoding="utf-8")
    raw = json.loads(text)
    entries = parse_pool(raw)

    assert validate_pool(entries) == []
    assert text == format_pool(entries, comment=raw.get("_comment")), (
        "word-pool.json is not in canonical form: run `python scripts/validate_word_pool.py --fix`"
    )


def test_shipped_pool_loads_with_hints():
    pool = load_pool(SHIPPED_POOL)
    assert len(pool) >= 10
    assert pool.hints_for("كتاب")


# ---- Entry rules


@pytest.mark.parametrize(
    "word",
    ["كتاب", "مدرسة", "أسد", "مسؤول", "ظل"],
)
def test_valid_words(word):
    assert entry_errors(PoolEntry(word)) == []


@pytest.mark.parametrize(
    ("word", "reason"),
    [
        ("book", "Latin"),
        ("كتابbook", "Latin"),
        ("كتاب جديد", "single word"),
        ("كِتَاب", "diacritics"),
        ("كتـاب", "diacritics"),  # tatweel
        ("كتاب١", "Arabic letters only"),  # Arabic-Indic digit
        ("كتاب!", "Arabic letters only"),
        ("ب", "letters long"),
        ("كتاب" * 4, "letters long"),  # 16 letters
    ],
)
def test_invalid_words(word, reason):
    errors = entry_errors(PoolEntry(word))
    assert any(reason in e for e in errors), errors


def test_hint_that_contains_the_word_is_rejected():
    errors = entry_errors(PoolEntry("كتاب", hints=("تجده على رفّ الكتاب",)))
    assert any("contains the word itself" in e for e in errors)


def test_empty_duplicate_and_padded_hints_are_rejected():
    errors = entry_errors(PoolEntry("بحر", hints=("واسع", "واسع", " ", " مالح")))
    assert any("more than once" in e for e in errors)
    assert any("empty hint" in e for e in errors)
    assert any("leading or trailing" in e for e in errors)


@pytest.mark.parametrize(
    ("word", "hint", "reveals"),
    [
        ("كتاب", "تجده في الكتاب", True),
        ("كتاب", "كتابه على الطاولة", True),
        ("كتاب", "كِتَاب قديم", True),  # diacritics in the hint do not hide it
        ("كتاب", "تجده في المكتبة", False),
        ("يد", "جهاز جديد", False),  # a two-letter word inside another word
        ("يد", "رفع اليد", True),
        ("يد", "يد واحدة", True),
    ],
)
def test_hint_reveals_word(word, hint, reveals):
    assert hint_reveals_word(word, hint) is reveals


def test_duplicate_words_are_rejected():
    problems = validate_pool([PoolEntry("بحر"), PoolEntry("قمر"), PoolEntry("بحر")])
    assert any("appears 2 times" in p for p in problems)


def test_empty_pool_is_rejected():
    assert validate_pool([]) == ["the pool is empty"]


# ---- File structure


def test_strings_and_objects_are_both_accepted():
    entries = parse_pool({"words": ["قمر", {"word": "بحر", "hints": ["مالح"]}]})
    assert entries == [PoolEntry("قمر"), PoolEntry("بحر", hints=("مالح",))]


@pytest.mark.parametrize(
    "raw",
    [
        ["كتاب"],  # a bare array: no "words" key
        {"words": "كتاب"},
        {"words": [42]},
        {"words": [{"hints": ["بلا كلمة"]}]},
        {"words": [{"word": "كتاب", "hints": "نص"}]},
        {"words": [{"word": "كتاب", "difficulty": 3}]},
    ],
)
def test_malformed_structure_is_rejected(raw):
    with pytest.raises(PoolError):
        parse_pool(raw)


def test_pinned_dates_are_rejected_with_an_explanation():
    with pytest.raises(PoolError, match="no longer pinned to dates"):
        parse_pool({"words": [{"word": "كتاب", "date": "2026-01-01"}]})


def test_load_pool_reports_every_problem(tmp_path):
    path = write(tmp_path, {"words": ["book", "كِتَاب", "بحر", "بحر"]})
    with pytest.raises(PoolError) as excinfo:
        load_pool(path)
    message = str(excinfo.value)
    assert "3 problem(s)" in message
    assert "book" in message and "كِتَاب" in message and "بحر" in message


def test_load_pool_missing_file(tmp_path):
    with pytest.raises(PoolError, match="not found"):
        load_pool(tmp_path / "nope.json")


def test_load_pool_invalid_json(tmp_path):
    with pytest.raises(PoolError, match="not valid JSON"):
        load_pool(write(tmp_path, "{not json"))


# ---- Canonical form and --fix


def test_format_pool_sorts_one_entry_per_line():
    text = format_pool([PoolEntry("قمر"), PoolEntry("بحر", hints=("مالح",))], comment="c")
    assert text == (
        "{\n"
        '  "_comment": "c",\n'
        '  "words": [\n'
        '    {"word": "بحر", "hints": ["مالح"]},\n'
        '    {"word": "قمر"}\n'
        "  ]\n"
        "}\n"
    )
    # Canonical text parses back to the same entries.
    assert parse_pool(json.loads(text)) == [PoolEntry("بحر", hints=("مالح",)), PoolEntry("قمر")]


def run_validator(*args):
    return subprocess.run(
        [sys.executable, "scripts/validate_word_pool.py", *args],
        cwd=API_ROOT,
        capture_output=True,
        text=True,
    )


def test_validator_passes_the_shipped_pool():
    result = run_validator()
    assert result.returncode == 0, result.stderr


def test_validator_fix_sorts_the_file(tmp_path):
    path = write(tmp_path, {"words": ["قمر", "بحر"]})

    assert run_validator("--file", str(path)).returncode == 1
    assert run_validator("--file", str(path), "--fix").returncode == 0
    assert path.read_text(encoding="utf-8") == format_pool([PoolEntry("بحر"), PoolEntry("قمر")])
    assert run_validator("--file", str(path)).returncode == 0


def test_validator_rejects_bad_words(tmp_path):
    path = write(tmp_path, format_pool([PoolEntry("بحر"), PoolEntry("book")]))
    result = run_validator("--file", str(path))
    assert result.returncode == 1
    assert "Latin" in result.stderr


# ---- The draw


def draw_days(words, days, rng, start=DAY):
    """Draw `days` consecutive dates and return the words, in date order."""
    used_on: dict[str, list[date]] = {}
    drawn = []
    for offset in range(days):
        target = start + timedelta(days=offset)
        word = pick_word(words, used_on, target, rng)
        used_on.setdefault(word, []).append(target)
        drawn.append(word)
    return drawn


WORDS = [f"كلمة{chr(0x0628 + i)}" for i in range(10)]


@pytest.mark.parametrize("seed", range(20))
def test_no_word_repeats_until_the_pool_is_used_up(seed):
    drawn = draw_days(WORDS, 30, random.Random(seed))
    for cycle in range(3):
        assert sorted(drawn[cycle * 10 : (cycle + 1) * 10]) == sorted(WORDS)


@pytest.mark.parametrize("seed", range(20))
def test_no_repeat_within_the_gap_when_the_pool_cycles(seed):
    drawn = draw_days(WORDS, 60, random.Random(seed))
    gap = min(MAX_REPEAT_GAP_DAYS, len(WORDS) // 2)
    for i, word in enumerate(drawn):
        assert word not in drawn[max(0, i - gap) : i]


def test_new_words_are_drawn_first():
    used_on = {w: [DAY - timedelta(days=100 + i)] for i, w in enumerate(WORDS)}
    assert pick_word([*WORDS, "جسر"], used_on, DAY, random.Random(0)) == "جسر"


def test_gap_looks_both_ways_for_archive_dates():
    # Filling in an old date: a word used the day after it is just as close.
    used_on = {"بحر": [DAY + timedelta(days=1)], "قمر": [DAY + timedelta(days=60)]}
    for seed in range(10):
        assert pick_word(["بحر", "قمر"], used_on, DAY, random.Random(seed)) == "قمر"


def test_gap_is_ignored_when_it_rules_out_everything():
    used_on = {"بحر": [DAY - timedelta(days=1)]}
    assert pick_word(["بحر"], used_on, DAY, random.Random(0)) == "بحر"


def test_words_drawn_but_since_removed_from_the_pool_are_ignored():
    used_on = {"قديم": [DAY - timedelta(days=1)], "بحر": [DAY - timedelta(days=50)]}
    assert pick_word(["بحر", "قمر"], used_on, DAY, random.Random(0)) == "قمر"


def test_empty_pool_cannot_be_drawn_from():
    with pytest.raises(ValueError):
        pick_word([], {}, DAY)


# ---- Launch date, game numbers and the date range


@pytest.fixture
def service(monkeypatch):
    """A ChallengeService whose clock is DAY and whose launch date is settable."""
    import app.services.challenge_service as module

    state = {"launch": None, "drawn": None}

    async def get_launch_date(db):
        return state["launch"]

    async def get_by_date(db, d):
        return state["drawn"]

    monkeypatch.setattr(module, "today_utc", lambda: DAY)
    monkeypatch.setattr(module.crud_daily_word, "get_launch_date", get_launch_date)
    monkeypatch.setattr(module.crud_daily_word, "get_by_date", get_by_date)
    return ChallengeService(), state


async def test_launch_is_today_before_any_game(service):
    svc, _ = service
    assert await svc.get_launch_date(db=None) == DAY
    assert await svc.game_number(db=None, challenge_date=DAY) == 1


async def test_game_number_counts_days_since_launch(service):
    svc, state = service
    state["launch"] = DAY - timedelta(days=9)
    assert await svc.game_number(db=None, challenge_date=DAY) == 10
    assert await svc.game_number(db=None, challenge_date=DAY - timedelta(days=9)) == 1


async def test_future_dates_are_never_drawn(service):
    svc, _ = service
    assert await svc.get_or_create_for_date(db=None, challenge_date=DAY + timedelta(1)) is None


async def test_dates_before_launch_are_never_drawn(service):
    svc, state = service
    state["launch"] = DAY - timedelta(days=3)
    assert await svc.get_or_create_for_date(db=None, challenge_date=DAY - timedelta(4)) is None


async def test_before_the_first_game_only_today_can_be_drawn(service):
    svc, _ = service
    assert await svc.get_or_create_for_date(db=None, challenge_date=DAY - timedelta(1)) is None
