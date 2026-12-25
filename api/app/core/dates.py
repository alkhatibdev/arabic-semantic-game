"""Date helpers."""

from datetime import date, datetime, timedelta, timezone

# Challenge days run on Mecca time (UTC+3, no daylight saving), so the word
# changes within an hour of midnight from the Nile to the Gulf. The web app
# uses the same offset (CHALLENGE_UTC_OFFSET_HOURS in web/lib/utils.ts).
CHALLENGE_TIMEZONE = timezone(timedelta(hours=3))


def challenge_date_of(moment: datetime) -> date:
    """The challenge date that was current at `moment` (an aware datetime)."""
    return moment.astimezone(CHALLENGE_TIMEZONE).date()


def current_challenge_date() -> date:
    """
    Today's challenge date.

    Every player in the world gets the same game for a given date, whatever
    their own time zone. date.today() would use the server's time zone instead.
    """
    return challenge_date_of(datetime.now(CHALLENGE_TIMEZONE))
