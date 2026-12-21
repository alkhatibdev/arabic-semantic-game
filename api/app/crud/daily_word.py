"""CRUD operations for DailyWord model."""

from collections import defaultdict
from datetime import date

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud.base import CRUDBase
from app.models.daily_word import DailyWord


class CRUDDailyWord(CRUDBase[DailyWord, DailyWord, DailyWord]):
    """CRUD operations for DailyWord model."""

    async def get_by_date(self, db: AsyncSession, challenge_date: date) -> DailyWord | None:
        """Get daily word by date."""
        result = await db.execute(select(DailyWord).where(DailyWord.date == challenge_date))
        return result.scalar_one_or_none()

    async def get_launch_date(self, db: AsyncSession) -> date | None:
        """The date of the first challenge ever drawn, or None before any has been."""
        result = await db.execute(select(func.min(DailyWord.date)))
        return result.scalar_one()

    async def get_usage(self, db: AsyncSession) -> dict[str, list[date]]:
        """Every word drawn so far, with the dates it was drawn for."""
        result = await db.execute(select(DailyWord.word, DailyWord.date))
        usage: dict[str, list[date]] = defaultdict(list)
        for word, challenge_date in result.all():
            usage[word].append(challenge_date)
        return dict(usage)

    async def create_daily_word(
        self, db: AsyncSession, word: str, challenge_date: date
    ) -> DailyWord:
        """Create a new daily word challenge."""
        daily_word = DailyWord(word=word, date=challenge_date)
        db.add(daily_word)
        await db.flush()
        await db.refresh(daily_word)
        return daily_word


daily_word = CRUDDailyWord(DailyWord)
