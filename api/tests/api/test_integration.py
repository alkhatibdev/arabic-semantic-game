"""
End-to-end API tests against a real PostgreSQL database.

Skipped unless RUN_INTEGRATION_TESTS=1 and DATABASE_URL points at a database
you are happy to have migrated and written to. CI provides both; locally:

    docker run -d --name pg -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:55432:5432 postgres:16-alpine
    RUN_INTEGRATION_TESTS=1 \
    DATABASE_URL=postgresql+asyncpg://postgres:postgres@127.0.0.1:55432/postgres \
    pytest tests/api

The embedding model is replaced with a deterministic fake, so these run in
seconds and need no model download.
"""

import asyncio
import os
import uuid
from datetime import timedelta

import httpx
import pytest

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_INTEGRATION_TESTS") != "1",
    reason="set RUN_INTEGRATION_TESTS=1 and DATABASE_URL to run",
)

from app.core.dates import current_challenge_date  # noqa: E402

TODAY = current_challenge_date()
LAUNCH = TODAY - timedelta(days=9)
# Not in the pool, so it can never be the answer.
WRONG_GUESS = "سيارة"


def _sync_engine():
    import sqlalchemy as sa

    from app.core.config import settings

    return sa.create_engine(settings.DATABASE_URL.replace("+asyncpg", ""))


def drawn_words() -> dict:
    """Every date drawn so far, and its word, read straight from the database."""
    import sqlalchemy as sa

    engine = _sync_engine()
    with engine.connect() as conn:
        rows = conn.execute(sa.text("SELECT date, word FROM daily_words")).all()
    engine.dispose()
    return dict(rows)


@pytest.fixture(scope="module")
def seeded_db(fake_model_module):
    """
    Rebuild the schema from scratch, as a game that launched nine days ago.

    Only launch day is stored. Every other date, today included, is drawn by
    the first request that opens it, exactly as in production.
    """
    import sqlalchemy as sa

    from alembic import command
    from alembic.config import Config

    # Drop the schema outright rather than `alembic downgrade base`: one of the
    # existing downgrades re-creates a unique constraint on word_hints that
    # seeded data can violate, so a downgrade is not a reliable reset.
    engine = _sync_engine()
    with engine.begin() as conn:
        conn.execute(sa.text("DROP SCHEMA public CASCADE; CREATE SCHEMA public;"))

    command.upgrade(Config("alembic.ini"), "head")

    with engine.begin() as conn:
        conn.execute(
            sa.text("INSERT INTO daily_words (word, date, created_at) VALUES ('كتاب', :d, now())"),
            {"d": LAUNCH},
        )
    engine.dispose()


@pytest.fixture(scope="module", autouse=True)
def private_hints():
    """
    Three hints for every word in the pool, in place of the private hints file.

    Installed before anything is drawn, since a word's hints are copied when it
    is drawn, and so that a maintainer's own private/hints.json never decides
    whether these tests pass.
    """
    from app.services.hint_file import HintBook, hint_loader
    from app.services.word_pool import pool_loader

    hints = ("تلميح أول", "تلميح ثان", "تلميح ثالث")
    previous = hint_loader._book
    hint_loader._book = HintBook({word: hints for word in pool_loader.pool.words})
    yield hint_loader._book
    hint_loader._book = previous


@pytest.fixture(autouse=True)
async def _fresh_pool():
    """
    Drop pooled connections between tests.

    app/db/session.py builds one global engine at import, pytest-asyncio gives
    each test its own event loop, and an asyncpg connection cannot be reused
    across loops.
    """
    yield
    from app.db.session import engine

    await engine.dispose()


@pytest.fixture
async def client(seeded_db):
    from app.main import app

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


@pytest.fixture
def player():
    return str(uuid.uuid4())


async def test_today_challenge_is_available(client):
    r = await client.get("/api/v1/challenges/today")
    assert r.status_code == 200
    assert r.json()["has_challenge"] is True
    # Launch day is game #1, so today is #10.
    assert r.json()["game_number"] == 10


async def test_future_challenge_is_refused(client):
    assert (await client.get("/api/v1/challenges/2099-01-01")).status_code == 403


async def test_malformed_date_is_rejected(client):
    assert (await client.get("/api/v1/challenges/not-a-date")).status_code == 400


async def test_new_player_state(client, player):
    r = await client.get(f"/api/v1/game/{TODAY}/state/{player}")
    assert r.status_code == 200
    body = r.json()
    assert body["max_hints"] == 3
    assert body["hints"] == []
    # The answer must not leak before the player has won or given up.
    assert body["game_status"]["target_word"] is None


async def test_guess_is_scored_and_idempotent(client, player):
    payload = {"user_id": player, "challenge_date": TODAY.isoformat(), "word": WRONG_GUESS}

    first = await client.post("/api/v1/game/guess", json=payload)
    assert first.status_code == 200
    assert first.json()["is_given_up"] is False
    assert first.json()["is_correct"] is False

    # Guessing the same word again must not create a second attempt.
    second = await client.post("/api/v1/game/guess", json=payload)
    assert second.json()["id"] == first.json()["id"]

    status = await client.get(f"/api/v1/game/{TODAY}/status/{player}")
    assert status.json()["attempts"] == 1


async def test_latin_input_scores_zero(client, player):
    r = await client.post(
        "/api/v1/game/guess",
        json={"user_id": player, "challenge_date": TODAY.isoformat(), "word": "hello"},
    )
    assert r.json()["similarity_score"] == 0.0


async def test_empty_guess_is_rejected(client, player):
    r = await client.post(
        "/api/v1/game/guess",
        json={"user_id": player, "challenge_date": TODAY.isoformat(), "word": "   "},
    )
    assert r.status_code == 400


async def test_oversized_guess_is_rejected(client, player):
    """
    A guess longer than MAX_GUESS_LENGTH must be refused by validation.

    `word` was an unbounded string, so a multi-megabyte value reached the
    embedding model and the database. guessed_word is also part of a btree
    unique index, which Postgres caps at ~2704 bytes per entry, so a long
    incompressible guess raised an unhandled database error rather than a 4xx.
    """
    from app.core.config import MAX_GUESS_LENGTH

    r = await client.post(
        "/api/v1/game/guess",
        json={
            "user_id": player,
            "challenge_date": TODAY.isoformat(),
            "word": "ك" * (MAX_GUESS_LENGTH + 1),
        },
    )
    assert r.status_code == 422

    # A word at the limit is still perfectly playable.
    ok = await client.post(
        "/api/v1/game/guess",
        json={
            "user_id": player,
            "challenge_date": TODAY.isoformat(),
            "word": "ك" * MAX_GUESS_LENGTH,
        },
    )
    assert ok.status_code == 200


async def test_hint_allowance_is_enforced(client, player, private_hints):
    for _ in range(3):
        r = await client.post(f"/api/v1/game/{TODAY}/hints/{player}")
        assert r.status_code == 200
        assert r.json()["hint_text"]

    assert (await client.post(f"/api/v1/game/{TODAY}/hints/{player}")).status_code == 403

    revealed = await client.get(f"/api/v1/game/{TODAY}/hints/{player}")
    assert len(revealed.json()) == 3

    # The hints are the ones the private hints file holds for today's word.
    expected = private_hints.hints_for(drawn_words()[TODAY])
    assert {h["hint_text"] for h in revealed.json()} == set(expected)


async def test_hints_are_per_player(client, player):
    await client.post(f"/api/v1/game/{TODAY}/hints/{player}")
    other = str(uuid.uuid4())
    assert (await client.get(f"/api/v1/game/{TODAY}/hints/{other}")).json() == []


async def test_giveup_is_distinguishable_from_a_win(client, player):
    r = await client.post(
        "/api/v1/game/giveup",
        json={"user_id": player, "challenge_date": TODAY.isoformat()},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["is_correct"] is True
    # The flag the frontend needs to render "you gave up" rather than "you won".
    assert body["is_given_up"] is True
    assert body["word"] == drawn_words()[TODAY]

    state = await client.get(f"/api/v1/game/{TODAY}/state/{player}")
    assert state.json()["game_status"]["target_word"] == drawn_words()[TODAY]


async def test_attempt_numbers_are_chronological(client, player):
    for word in ("شجرة", "قمر", "بحر"):
        await client.post(
            "/api/v1/game/guess",
            json={"user_id": player, "challenge_date": TODAY.isoformat(), "word": word},
        )

    r = await client.get(f"/api/v1/game/{TODAY}/guesses/{player}")
    numbers = [g["attempt_number"] for g in r.json()]
    assert numbers == list(range(1, len(numbers) + 1))


async def test_status_for_unseeded_date_is_404(client, player):
    assert (await client.get(f"/api/v1/game/1999-01-01/status/{player}")).status_code == 404


async def test_hints_are_numbered_sequentially(client, player):
    """
    Every hint for a word needs a distinct 1-based order.

    They were all created with hint_order=0, which collapsed the UI's 1⃣2⃣3⃣
    numbering to a generic icon and gave the hint list duplicate React keys.
    """
    for _ in range(3):
        await client.post(f"/api/v1/game/{TODAY}/hints/{player}")

    revealed = await client.get(f"/api/v1/game/{TODAY}/hints/{player}")
    orders = sorted(h["hint_order"] for h in revealed.json())
    assert orders == [1, 2, 3]


# ---- The draw


async def test_concurrent_first_opens_draw_one_word(client):
    """Everyone opening a new date at once must get one word, not one each."""
    day = TODAY - timedelta(days=3)
    responses = await asyncio.gather(*(client.get(f"/api/v1/challenges/{day}") for _ in range(5)))
    assert all(r.status_code == 200 and r.json()["has_challenge"] for r in responses)
    assert day in drawn_words()


async def test_every_player_gets_the_same_word(client):
    day = TODAY - timedelta(days=2)
    words = set()
    for _ in range(3):
        r = await client.post(
            "/api/v1/game/giveup",
            json={"user_id": str(uuid.uuid4()), "challenge_date": day.isoformat()},
        )
        words.add(r.json()["word"])
    assert words == {drawn_words()[day]}


async def test_archive_date_is_drawn_on_first_visit_with_its_number(client):
    day = LAUNCH + timedelta(days=4)
    r = await client.get(f"/api/v1/challenges/{day}")
    assert r.json()["has_challenge"] is True
    assert r.json()["game_number"] == 5
    # Drawing an old date late renumbers nothing.
    assert (await client.get("/api/v1/challenges/today")).json()["game_number"] == 10


async def test_dates_before_launch_have_no_game(client, player):
    day = LAUNCH - timedelta(days=1)
    r = await client.get(f"/api/v1/challenges/{day}")
    assert r.status_code == 200
    assert r.json()["has_challenge"] is False
    assert (await client.get(f"/api/v1/game/{day}/status/{player}")).status_code == 404
    assert day not in drawn_words()


async def test_ten_days_draw_ten_different_words(client):
    """The pool has ten words: none repeats until all ten have been used."""
    for offset in range(10):
        await client.get(f"/api/v1/challenges/{LAUNCH + timedelta(days=offset)}")

    words = [w for d, w in drawn_words().items() if LAUNCH <= d <= TODAY]
    assert len(words) == 10
    assert len(set(words)) == 10


# ---- Hints written on demand
#
# Launch day's word was inserted directly, so it has no hints of its own.


@pytest.fixture
def llm(monkeypatch):
    """Turn hint generation on, with a stand-in for the model."""
    import sqlalchemy as sa

    from app.core.config import settings
    from app.services.hint_generator import HintUnavailable, hint_generator

    monkeypatch.setattr(settings, "HINT_LLM_ENABLED", True)
    monkeypatch.setattr(settings, "HINT_LLM_MODEL", "test-model")

    class LLM:
        calls = 0
        down = False

    fake = LLM()

    async def generate(word, existing):
        fake.calls += 1
        number = len(existing) + 1
        await asyncio.sleep(0.2)
        if fake.down:
            raise HintUnavailable("down")
        return f"تلميح {number}"

    monkeypatch.setattr(hint_generator, "generate", generate)
    yield fake

    engine = _sync_engine()
    with engine.begin() as conn:
        conn.execute(sa.text("DELETE FROM word_hints WHERE generated_by IS NOT NULL"))
    engine.dispose()


async def test_no_hints_and_no_generation_is_404(client, player):
    assert (await client.post(f"/api/v1/game/{LAUNCH}/hints/{player}")).status_code == 404


async def test_a_generated_hint_is_shared_with_later_players(client, player, llm):
    first = await client.post(f"/api/v1/game/{LAUNCH}/hints/{player}")
    assert first.status_code == 200
    assert first.json() == {"hint_text": "تلميح 1", "hint_order": 1}

    second = await client.post(f"/api/v1/game/{LAUNCH}/hints/{uuid.uuid4()}")
    assert second.json() == first.json()
    assert llm.calls == 1

    for _ in range(2):
        assert (await client.post(f"/api/v1/game/{LAUNCH}/hints/{player}")).status_code == 200
    assert (await client.post(f"/api/v1/game/{LAUNCH}/hints/{player}")).status_code == 403
    assert llm.calls == 3


async def test_a_crowd_asking_at_once_costs_one_call_and_blocks_nobody(client, player, llm):
    """
    Forty players is far more than the fifteen connections in the pool. If
    waiting for the model held one each, the unrelated request would starve.
    """
    crowd = [
        asyncio.create_task(client.post(f"/api/v1/game/{LAUNCH}/hints/{uuid.uuid4()}"))
        for _ in range(40)
    ]
    await asyncio.sleep(0.1)
    other = await asyncio.wait_for(client.get(f"/api/v1/game/{TODAY}/state/{player}"), timeout=5)
    assert other.status_code == 200

    responses = await asyncio.gather(*crowd)
    assert {r.status_code for r in responses} == {200}
    assert {r.json()["hint_text"] for r in responses} == {"تلميح 1"}
    assert llm.calls == 1


@pytest.mark.parametrize("day", [LAUNCH, TODAY], ids=["generated", "from-the-hints-file"])
async def test_a_double_click_uses_one_hint(client, player, llm, day):
    """A brand-new player, too: both requests also try to create the user."""
    responses = await asyncio.gather(
        *(client.post(f"/api/v1/game/{day}/hints/{player}") for _ in range(2))
    )
    assert [r.status_code for r in responses] == [200, 200]
    assert responses[0].json() == responses[1].json()
    assert len((await client.get(f"/api/v1/game/{day}/hints/{player}")).json()) == 1


async def test_a_failing_model_is_a_503_that_costs_the_player_nothing(client, player, llm):
    llm.down = True
    r = await client.post(f"/api/v1/game/{LAUNCH}/hints/{player}")
    assert r.status_code == 503
    assert "تلميح" in r.json()["detail"]
    assert (await client.get(f"/api/v1/game/{LAUNCH}/hints/{player}")).json() == []

    # Words that already have hints are unaffected.
    assert (await client.post(f"/api/v1/game/{TODAY}/hints/{player}")).status_code == 200


async def test_generation_stops_at_the_per_word_limit(client, player, llm, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "MAX_GENERATED_HINTS_PER_WORD", 2)
    codes = [
        (await client.post(f"/api/v1/game/{LAUNCH}/hints/{player}")).status_code for _ in range(3)
    ]
    assert codes == [200, 200, 404]
    assert llm.calls == 2


async def test_a_word_that_comes_round_again_starts_with_fresh_hints(client, player):
    """Hints used in one game must not be spent, or shown, in a later one."""
    import sqlalchemy as sa

    earlier = TODAY - timedelta(days=1)
    await client.get(f"/api/v1/challenges/{earlier}")
    original = drawn_words()[earlier]

    def set_word(word):
        engine = _sync_engine()
        with engine.begin() as conn:
            conn.execute(
                sa.text("UPDATE daily_words SET word = :w WHERE date = :d"),
                {"w": word, "d": earlier},
            )
        engine.dispose()

    set_word(drawn_words()[TODAY])
    try:
        for _ in range(3):
            await client.post(f"/api/v1/game/{earlier}/hints/{player}")
        state = (await client.get(f"/api/v1/game/{TODAY}/state/{player}")).json()
        assert state["hints"] == []
        assert (await client.post(f"/api/v1/game/{TODAY}/hints/{player}")).status_code == 200
    finally:
        set_word(original)


# ---- Streaks


def record_win_on_the_day(player: str, day) -> None:
    """A win for `day`, stored as if it was made at noon that day, Mecca time."""
    from datetime import datetime, time

    import sqlalchemy as sa

    from app.core.dates import CHALLENGE_TIMEZONE

    engine = _sync_engine()
    with engine.begin() as conn:
        conn.execute(
            sa.text("INSERT INTO users (id, created_at) VALUES (:u, now()) ON CONFLICT DO NOTHING"),
            {"u": player},
        )
        conn.execute(
            sa.text(
                "INSERT INTO user_guesses (user_id, daily_word_id, guessed_word,"
                " similarity_score, cosine_similarity, is_correct, is_given_up, created_at)"
                " SELECT :u, id, word, 100, 1, true, false, :at FROM daily_words WHERE date = :d"
            ),
            {"u": player, "d": day, "at": datetime.combine(day, time(12), CHALLENGE_TIMEZONE)},
        )
    engine.dispose()


async def streak_of(client, player: str) -> int:
    r = await client.get(f"/api/v1/game/streak/{player}")
    assert r.status_code == 200
    return r.json()["streak"]


async def test_a_new_player_has_no_streak(client, player):
    assert await streak_of(client, player) == 0


async def test_winning_today_extends_yesterdays_streak(client, player):
    yesterday = TODAY - timedelta(days=1)
    await client.get(f"/api/v1/challenges/{yesterday}")
    record_win_on_the_day(player, yesterday)
    # Today is not played yet: the streak is still alive.
    assert await streak_of(client, player) == 1

    await client.post(
        "/api/v1/game/guess",
        json={"user_id": player, "challenge_date": TODAY.isoformat(), "word": drawn_words()[TODAY]},
    )
    assert await streak_of(client, player) == 2


async def test_winning_an_old_day_late_does_not_count(client, player):
    day = TODAY - timedelta(days=1)
    await client.get(f"/api/v1/challenges/{day}")
    await client.post(
        "/api/v1/game/guess",
        json={"user_id": player, "challenge_date": day.isoformat(), "word": drawn_words()[day]},
    )
    assert await streak_of(client, player) == 0


async def test_giving_up_today_ends_the_streak(client, player):
    yesterday = TODAY - timedelta(days=1)
    await client.get(f"/api/v1/challenges/{yesterday}")
    record_win_on_the_day(player, yesterday)

    await client.post(
        "/api/v1/game/giveup", json={"user_id": player, "challenge_date": TODAY.isoformat()}
    )
    assert await streak_of(client, player) == 0
