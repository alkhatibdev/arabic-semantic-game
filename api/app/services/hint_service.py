"""Hint-related services."""

import asyncio
import logging
from uuid import UUID
from weakref import WeakValueDictionary

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.crud.user import user as crud_user
from app.crud.word_hint import word_hint as crud_word_hint
from app.models.daily_word import DailyWord
from app.models.word_hint import WordHint
from app.schemas.general import BasicResponse
from app.schemas.word_hint import WordHintsRequest
from app.services.hint_generator import HintUnavailable, hint_generator

logger = logging.getLogger(__name__)

# First key of the two-part Postgres advisory lock taken to save a generated
# hint. The second is a hash of the word.
HINT_LOCK_KEY = 0x48494E54  # "HINT"


class HintService:
    """Service for hint-related operations."""

    def __init__(self) -> None:
        # One lock per word being generated. Weak, so a lock disappears once
        # nobody holds it or waits for it.
        self._generating: WeakValueDictionary[str, asyncio.Lock] = WeakValueDictionary()

    async def set_hints(self, db: AsyncSession, request: WordHintsRequest) -> BasicResponse:
        """Set hints for a word, skipping texts that already exist."""
        current = await crud_word_hint.get_hints_for_word(db=db, word=request.word)
        existing = {h.hint_text for h in current}
        next_order = max((h.hint_order for h in current), default=0) + 1

        created = 0
        for hint in request.hints:
            text = hint.strip()
            if not text or text in existing:
                continue
            await crud_word_hint.create_hint(
                db=db, word=request.word, hint_text=text, hint_order=next_order
            )
            existing.add(text)
            next_order += 1
            created += 1

        return BasicResponse(success=True, message=f"Created {created} hint(s)")

    async def get_user_provided_hints(
        self, db: AsyncSession, user_id: UUID, daily_word_id: int
    ) -> list[WordHint]:
        """Get the hints already revealed to a user in one day's game."""
        return await crud_word_hint.get_word_hints_for_user(
            db=db, user_id=user_id, daily_word_id=daily_word_id
        )

    async def get_hints_for_word(self, db: AsyncSession, word: str) -> list[str]:
        """Get all hint texts for a word."""
        hints = await crud_word_hint.get_hints_for_word(db=db, word=word)
        return [h.hint_text for h in hints]

    async def provide_hint(
        self, db: AsyncSession, user_id: UUID, daily_word: DailyWord
    ) -> WordHint:
        """
        Reveal the next unseen hint for a user in one day's game.

        Hints are shared: everyone gets the same ones in the same order. One is
        generated only when a player has seen every hint the word has.
        """
        # Read first, before anything that can wait. A double-clicked button makes
        # two requests; reading the same list here is what gives both the same
        # next hint, instead of using up two.
        seen = await self.get_user_provided_hints(
            db=db, user_id=user_id, daily_word_id=daily_word.id
        )
        if len(seen) >= settings.MAX_HINTS_PER_USER:
            raise HTTPException(
                status_code=403, detail="You have already used all hints for this word"
            )

        await crud_user.get_or_create(db, user_id)

        seen_ids = [h.id for h in seen]
        hint = await crud_word_hint.get_new_hint(db=db, word=daily_word.word, not_in=seen_ids)
        if not hint:
            hint = await self._generate_hint(db=db, word=daily_word.word, seen_ids=seen_ids)
        if not hint:
            logger.info("No hints available for word id=%s", daily_word.id)
            raise HTTPException(status_code=404, detail="No hints available for this word")

        await crud_word_hint.create_user_word_hint(
            db=db, user_id=user_id, word_hint_id=hint.id, daily_word_id=daily_word.id
        )
        return hint

    async def _generate_hint(
        self, db: AsyncSession, word: str, seen_ids: list[int]
    ) -> WordHint | None:
        """
        Write a new hint for a word and save it for everyone.

        Returns None when the word is not getting any more hints: generation is
        off, or the word is at its limit. Raises a 503 when it might work later.
        """
        if not settings.HINT_LLM_ENABLED:
            return None

        # The model can take seconds, and so can the wait for another player's
        # request. commit() hands the database connection back for the duration.
        # Holding it would let a handful of players waiting for one hint use up
        # the pool and stall every other request.
        await db.commit()

        lock = self._generating.setdefault(word, asyncio.Lock())
        async with lock:
            # The request ahead of this one may have just written it.
            hint = await crud_word_hint.get_new_hint(db=db, word=word, not_in=seen_ids)
            if hint:
                return hint
            existing = await self.get_hints_for_word(db=db, word=word)
            if len(existing) >= settings.MAX_GENERATED_HINTS_PER_WORD:
                return None
            await db.commit()

            try:
                text = await hint_generator.generate(word, existing)
            except HintUnavailable as e:
                raise HTTPException(
                    status_code=503, detail="تعذّر تجهيز تلميح الآن، حاول مرة أخرى بعد قليل"
                ) from e

            # The lock above covers this process. This one covers the others:
            # if another worker got there first, use its hint and drop ours.
            await db.execute(select(func.pg_advisory_xact_lock(HINT_LOCK_KEY, func.hashtext(word))))
            hint = await crud_word_hint.get_new_hint(db=db, word=word, not_in=seen_ids)
            if not hint:
                hint = await crud_word_hint.create_hint(
                    db=db, word=word, hint_text=text, generated_by=settings.HINT_LLM_MODEL
                )
            # Before releasing the lock, so the next request in line sees it.
            await db.commit()
            return hint


# Global hint service instance
hint_service = HintService()
