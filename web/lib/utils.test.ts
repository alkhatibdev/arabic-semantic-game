import { describe, expect, it } from "vitest";
import { challengeHref } from "./routes";
import {
  formatChallengeDate,
  formatCountdown,
  getTodayDate,
  msUntilNextChallenge,
  shiftDateUTC,
} from "./utils";

describe("challenge dates", () => {
  it("takes today's date in Mecca time, wherever the player is", () => {
    expect(getTodayDate(new Date("2026-12-22T20:59:59Z"))).toBe("2026-12-22");
    expect(getTodayDate(new Date("2026-12-22T21:00:00Z"))).toBe("2026-12-23");
    expect(getTodayDate(new Date("2026-12-22T16:30:00-05:00"))).toBe("2026-12-23");
  });

  it("shifts across months, years and leap days", () => {
    expect(shiftDateUTC("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDateUTC("2028-03-01", -1)).toBe("2028-02-29");
    expect(shiftDateUTC("2026-12-22", -22)).toBe("2026-11-30");
  });

  it("formats a date the way the top bar shows it", () => {
    expect(formatChallengeDate("2026-12-22")).toBe("22 ديسمبر");
    expect(formatChallengeDate("2026-01-01")).toBe("1 يناير");
  });

  it("links today's challenge to the home page", () => {
    expect(challengeHref("2026-12-22", "2026-12-22")).toBe("/");
    expect(challengeHref("2026-12-21", "2026-12-22")).toBe("/game/2026-12-21");
  });
});

describe("countdown to the next challenge", () => {
  it("counts to midnight Mecca time", () => {
    expect(msUntilNextChallenge(new Date("2026-12-22T20:59:59Z"))).toBe(1000);
    expect(msUntilNextChallenge(new Date("2026-12-22T21:00:00Z"))).toBe(24 * 3600 * 1000);
    expect(msUntilNextChallenge(new Date("2026-12-22T00:00:00Z"))).toBe(21 * 3600 * 1000);
  });

  it("formats as hours, minutes and seconds", () => {
    expect(formatCountdown((14 * 3600 + 27 * 60 + 9) * 1000 + 400)).toBe("14:27:09");
    expect(formatCountdown(-5)).toBe("00:00:00");
  });
});
