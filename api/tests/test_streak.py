"""Tests for challenge dates and win streaks."""

from datetime import UTC, date, datetime, timedelta

from app.core.dates import challenge_date_of
from app.services.streak_service import count_streak

TODAY = date(2026, 12, 25)


def days_before(*offsets: int) -> set[date]:
    return {TODAY - timedelta(days=offset) for offset in offsets}


def test_the_day_changes_at_midnight_mecca_time():
    # 21:00 UTC is midnight in Mecca.
    assert challenge_date_of(datetime(2026, 12, 24, 20, 59, tzinfo=UTC)) == date(2026, 12, 24)
    assert challenge_date_of(datetime(2026, 12, 24, 21, 0, tzinfo=UTC)) == date(2026, 12, 25)


def test_no_wins_is_no_streak():
    assert count_streak(set(), TODAY, gave_up_today=False) == 0


def test_counts_consecutive_days_up_to_today():
    assert count_streak(days_before(0, 1, 2), TODAY, gave_up_today=False) == 3


def test_a_missed_day_ends_the_streak():
    assert count_streak(days_before(0, 1, 3, 4, 5), TODAY, gave_up_today=False) == 2


def test_today_not_yet_played_keeps_yesterdays_streak():
    assert count_streak(days_before(1, 2), TODAY, gave_up_today=False) == 2


def test_missing_yesterday_ends_it_even_before_today_is_played():
    assert count_streak(days_before(2, 3), TODAY, gave_up_today=False) == 0


def test_giving_up_today_ends_it_at_once():
    assert count_streak(days_before(1, 2), TODAY, gave_up_today=True) == 0
