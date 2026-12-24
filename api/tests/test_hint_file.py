"""Tests for the private hints file (app/services/hint_file.py)."""

import json
import logging
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from app.services.hint_file import (
    HintBook,
    HintFileError,
    HintLoader,
    hint_errors,
    hint_reveals_word,
    load_hints,
    parse_hints,
)
from app.services.word_pool import PoolEntry, format_pool

API_ROOT = Path(__file__).parent.parent


def write(tmp_path, payload, name="hints.json") -> Path:
    path = tmp_path / name
    text = payload if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False)
    path.write_text(text, encoding="utf-8")
    return path


# ---- Hint rules


def test_hint_that_contains_the_word_is_rejected():
    errors = hint_errors("كتاب", ["تجده على رفّ الكتاب"])
    assert any("contains the word itself" in e for e in errors)


def test_empty_duplicate_and_padded_hints_are_rejected():
    errors = hint_errors("بحر", ["واسع", "واسع", " ", " مالح"])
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


# ---- File structure


def test_parse_hints_keeps_each_words_order():
    assert parse_hints({"hints": {"بحر": ["واسع", "مالح"]}}) == {"بحر": ("واسع", "مالح")}


@pytest.mark.parametrize(
    "raw",
    [
        {"words": []},  # a pool, not a hints file
        {"hints": ["واسع"]},
        {"hints": {"بحر": "واسع"}},
        {"hints": {"بحر": [1]}},
        ["بحر"],
    ],
)
def test_malformed_structure_is_rejected(raw):
    with pytest.raises(HintFileError):
        parse_hints(raw)


def test_load_hints_reports_every_problem(tmp_path):
    path = write(tmp_path, {"hints": {"بحر": ["في البحر", "واسع", "واسع"], "قمر": [" "]}})
    with pytest.raises(HintFileError) as excinfo:
        load_hints(path)
    message = str(excinfo.value)
    assert "3 problem(s)" in message
    assert "بحر" in message and "قمر" in message


def test_load_hints_invalid_json(tmp_path):
    with pytest.raises(HintFileError, match="not valid JSON"):
        load_hints(write(tmp_path, "{not json"))


def test_hint_book_lookups():
    book = HintBook({"بحر": ("واسع",), "سفينة": ("فوق الماء",)})
    assert book.hints_for("بحر") == ("واسع",)
    assert book.hints_for("قمر") == ()
    assert book.words_not_in(["بحر", "قمر"]) == ["سفينة"]


# ---- Loading at startup


@pytest.fixture
def hints_file_setting(monkeypatch):
    from app.core.config import settings

    def point_at(path):
        monkeypatch.setattr(settings, "HINTS_FILE", str(path))

    return point_at


def test_a_missing_file_means_no_hints(tmp_path, hints_file_setting):
    hints_file_setting(tmp_path / "nope.json")
    assert HintLoader().load(["بحر"]).hints_for("بحر") == ()


def test_an_invalid_file_stops_startup(tmp_path, hints_file_setting):
    hints_file_setting(write(tmp_path, {"hints": {"بحر": ["ماء البحر مالح"]}}))
    with pytest.raises(HintFileError):
        HintLoader().load(["بحر"])


def test_hints_for_words_not_in_the_pool_are_pointed_out(
    tmp_path, hints_file_setting, caplog, monkeypatch
):
    # Alembic's logging setup disables existing loggers, and the integration
    # suite runs it before this test.
    monkeypatch.setattr(logging.getLogger("app.services.hint_file"), "disabled", False)
    hints_file_setting(write(tmp_path, {"hints": {"بحر": ["واسع"], "سفينة": ["فوق الماء"]}}))
    book = HintLoader().load(["بحر"])
    assert book.hints_for("بحر") == ("واسع",)
    assert "not in the pool" in caplog.text


# ---- Kept out of the repository and the image


def test_the_default_hints_file_is_outside_the_docker_build_context():
    """The API image is built from api/ and published, so the file must not be in it."""
    from app.core.config import Settings
    from app.services.word_pool import resolve_path

    default = Settings.model_fields["HINTS_FILE"].default
    assert not resolve_path(default).is_relative_to(API_ROOT)


def test_git_ignores_the_hints_file():
    if shutil.which("git") is None:
        pytest.skip("git is not installed")
    path = API_ROOT.parent / "private" / "hints.json"
    result = subprocess.run(
        ["git", "check-ignore", "--no-index", "--quiet", str(path)],
        cwd=API_ROOT.parent,
        capture_output=True,
    )
    if result.returncode == 128:
        pytest.skip("not a git checkout")
    assert result.returncode == 0, "private/hints.json must be ignored by git"


# ---- The validator


def run_validator(*args):
    return subprocess.run(
        [sys.executable, "scripts/validate_word_pool.py", *args],
        cwd=API_ROOT,
        capture_output=True,
        text=True,
    )


def test_validator_checks_the_hints_file(tmp_path):
    # A pool of its own, so the test holds whatever words the real pool gains.
    pool = tmp_path / "pool.json"
    pool.write_text(format_pool([PoolEntry("بحر")]), encoding="utf-8")

    good = write(tmp_path, {"hints": {"بحر": ["واسع"], "سفينة": ["فوق الماء"]}})
    result = run_validator("--file", str(pool), "--hints", str(good))
    assert result.returncode == 0, result.stderr
    assert "سفينة" in result.stderr  # not in the pool

    bad = write(tmp_path, {"hints": {"بحر": ["ماء البحر مالح"]}}, name="bad.json")
    result = run_validator("--file", str(pool), "--hints", str(bad))
    assert result.returncode == 1
    assert "contains the word itself" in result.stderr


def test_validator_needs_a_hints_file_it_was_given(tmp_path):
    assert run_validator("--hints", str(tmp_path / "nope.json")).returncode == 1
