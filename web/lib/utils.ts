import type { GtagParams } from "@/types/analytics";

/**
 * Challenge days run on Mecca time (UTC+3, no daylight saving), so the word
 * changes within an hour of midnight from the Nile to the Gulf. The API uses
 * the same offset (CHALLENGE_TIMEZONE in api/app/core/dates.py).
 */
export const CHALLENGE_UTC_OFFSET_HOURS = 3;
const OFFSET_MS = CHALLENGE_UTC_OFFSET_HOURS * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

/** Today's challenge date (YYYY-MM-DD): the same for every player, wherever they are. */
export function getTodayDate(now: Date = new Date()): string {
  return new Date(now.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Shift a YYYY-MM-DD date by whole days, doing the arithmetic in UTC.
 *
 * A challenge date is a calendar date, not a moment, so this must not
 * round-trip through local time - date-fns' format() did, which moved the date
 * by a day for anyone west of UTC.
 */
export function shiftDateUTC(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Western digits, like every other number in the interface.
const challengeDateFormat = new Intl.DateTimeFormat("ar-u-nu-latn", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "22 ديسمبر" */
export function formatChallengeDate(date: string): string {
  return challengeDateFormat.format(new Date(`${date}T00:00:00Z`));
}

/** Milliseconds from `now` until the next challenge starts, at midnight Mecca time. */
export function msUntilNextChallenge(now: Date = new Date()): number {
  const sinceMidnight = (((now.getTime() + OFFSET_MS) % DAY_MS) + DAY_MS) % DAY_MS;
  return DAY_MS - sinceMidnight;
}

/** "14:27:09" */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
}

export function sendGAEvent(eventName: string, eventParams: GtagParams = {}) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (typeof window !== "undefined" && window.gtag && gaId) {
    window.gtag("event", eventName, eventParams);
  }
}
