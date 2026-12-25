"""Win streaks: how many days in a row a player has found the word."""

from datetime import date, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dates import challenge_date_of, current_challenge_date
from app.crud.guess import user_guess as crud_user_guess


def count_streak(won: set[date], today: date, gave_up_today: bool) -> int:
    """
    Days in a row, up to today, in `won`.

    A day not yet played does not end the streak: until today is won it runs
    up to yesterday. Giving up today ends it at once.
    """
    if gave_up_today:
        return 0
    day = today if today in won else today - timedelta(days=1)
    streak = 0
    while day in won:
        streak += 1
        day -= timedelta(days=1)
    return streak


class StreakService:
    """Works out a player's streak from the games they finished."""

    async def get_streak(self, db: AsyncSession, user_id: UUID) -> int:
        """
        The player's current streak.

        A day counts only when its word was found on the day itself, so playing
        the archive cannot build or mend a streak.
        """
        today = current_challenge_date()
        won: set[date] = set()
        gave_up_today = False
        for day, ended_at, gave_up in await crud_user_guess.get_finishes(db, user_id):
            if gave_up:
                gave_up_today = gave_up_today or day == today
            elif challenge_date_of(ended_at) == day:
                won.add(day)
        return count_streak(won, today, gave_up_today)


streak_service = StreakService()
