"""Date helpers."""

from datetime import date, datetime, timezone


def today_utc() -> date:
    """
    The current challenge date.

    Challenge dates are UTC everywhere: the web app computes "today" in UTC too
    (web/lib/utils.ts), so every player in the world gets the same game for a
    given date. date.today() would use the server's local timezone instead.
    """
    return datetime.now(timezone.utc).date()
