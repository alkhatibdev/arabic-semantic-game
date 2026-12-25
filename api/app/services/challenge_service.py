"""
Which word belongs to which date.

A date's word is drawn from the word pool the first time anyone opens that
date, today or any past date since launch, and stored in daily_words, so every
later player gets the same one. Future dates are never drawn. Until a date is
drawn its word does not exist anywhere, so the pool can be public without
revealing any answer. See docs/word-pool.md.
"""

import logging
import random
from collections.abc import Mapping, Sequence
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dates import current_challenge_date
from app.crud.daily_word import daily_word as crud_daily_word
from app.models.daily_word import DailyWord
from app.schemas.word_hint import WordHintsRequest
from app.services.hint_file import hint_loader
from app.services.hint_service import hint_service
from app.services.word_pool import pool_loader

logger = logging.getLogger(__name__)

# Key for the Postgres advisory lock that lets one draw run at a time. Any
# constant works, as long as nothing else in the database uses it.
DRAW_LOCK_KEY = 0x574F5244  # "WORD"

# Once the whole pool has been used, a word may come round again, but not
# within this many days of an earlier use. Capped at half the pool, or a small
# pool would have no word left to draw.
MAX_REPEAT_GAP_DAYS = 30

# The draw has to be unguessable, so it does not use the seedable default
# generator.
_system_random = random.SystemRandom()


def pick_word(
    words: Sequence[str],
    used_on: Mapping[str, Sequence[date]],
    target: date,
    rng: random.Random = _system_random,
) -> str:
    """
    Choose the word for `target` from the pool.

    Least used first: only the words drawn the fewest times are candidates, so
    every word is used once before any word is used twice, and words newly
    added to the pool are drawn next. Among those, skip any used within the
    repeat gap of `target`, looking both ways because archive dates are drawn
    out of order. If the gap rules out every candidate, ignore it.
    """
    if not words:
        raise ValueError("the word pool is empty")

    gap = min(MAX_REPEAT_GAP_DAYS, len(words) // 2)

    def times_used(word: str) -> int:
        return len(used_on.get(word, ()))

    def too_close(word: str) -> bool:
        return any(abs((used - target).days) <= gap for used in used_on.get(word, ()))

    fewest = min(times_used(w) for w in words)
    least_used = sorted(w for w in words if times_used(w) == fewest)
    spaced = [w for w in least_used if not too_close(w)]
    return rng.choice(spaced or least_used)


class ChallengeService:
    """Draws, stores and numbers the daily challenges."""

    async def get_launch_date(self, db: AsyncSession) -> date:
        """
        Day one of the game: the first date ever drawn.

        Before any game has been played it is today, so the very first draw
        has to be today's, and nothing earlier can ever be drawn afterwards.
        """
        return await crud_daily_word.get_launch_date(db) or current_challenge_date()

    async def game_number(self, db: AsyncSession, challenge_date: date) -> int:
        """
        The 1-based number of a date's game, counted in days since launch.

        Computed from the date rather than by counting rows, because archive
        dates can be drawn out of order: counting would renumber every later
        game, and the numbers in results players have already shared.
        """
        launch = await self.get_launch_date(db)
        return (challenge_date - launch).days + 1

    async def get_or_create_for_date(
        self, db: AsyncSession, challenge_date: date
    ) -> DailyWord | None:
        """
        The challenge for a date, drawing its word if nobody has opened it yet.

        Returns None for a date with no game: one in the future, or one before
        launch.
        """
        if challenge_date > current_challenge_date():
            return None

        existing = await crud_daily_word.get_by_date(db, challenge_date)
        if existing:
            return existing

        if challenge_date < await self.get_launch_date(db):
            return None

        # One draw at a time. Draws happen once per date, ever, so this never
        # contends for long. It stops two requests drawing the same date twice,
        # and two dates drawing the same word at the same moment.
        await db.execute(select(func.pg_advisory_xact_lock(DRAW_LOCK_KEY)))

        # Another request may have drawn this date while we waited.
        existing = await crud_daily_word.get_by_date(db, challenge_date)
        if existing:
            return existing

        pool = pool_loader.pool
        usage = await crud_daily_word.get_usage(db)
        word = pick_word(pool.words, usage, challenge_date)

        daily_word = await crud_daily_word.create_daily_word(
            db=db, word=word, challenge_date=challenge_date
        )
        # From the private hints file: hints are never published with the pool.
        hints = hint_loader.book.hints_for(word)
        if hints:
            await hint_service.set_hints(
                db=db, request=WordHintsRequest(word=word, hints=list(hints))
            )

        # Commit now rather than at the end of the request. That releases the
        # lock, so the other players opening the same new date (everyone, just
        # after midnight) are not held up while this request finishes.
        await db.commit()
        logger.info("Drew the word for %s", challenge_date)
        return daily_word


# Global challenge service instance
challenge_service = ChallengeService()
