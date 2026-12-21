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

from app.core.dates import today_utc  # noqa: E402

TODAY = today_utc()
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


async def test_hint_allowance_is_enforced(client, player):
    for _ in range(3):
        r = await client.post(f"/api/v1/game/{TODAY}/hints/{player}")
        assert r.status_code == 200
        assert r.json()["hint_text"]

    assert (await client.post(f"/api/v1/game/{TODAY}/hints/{player}")).status_code == 403

    revealed = await client.get(f"/api/v1/game/{TODAY}/hints/{player}")
    assert len(revealed.json()) == 3

    # The hints are the ones that ship with today's word in the pool.
    from app.services.word_pool import pool_loader

    shipped = pool_loader.pool.hints_for(drawn_words()[TODAY])
    assert {h["hint_text"] for h in revealed.json()} == set(shipped)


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
