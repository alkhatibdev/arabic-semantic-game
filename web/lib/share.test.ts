import { describe, expect, it } from "vitest";
import { attemptsLabel, hintsUsedLabel } from "./arabic";
import { copy } from "./copy";
import { MAX_JOURNEY_STEPS, buildShareText } from "./share";

const { share } = copy;

describe("buildShareText", () => {
  it("gives the game, the effort and a marker per guess", () => {
    const text = buildShareText({
      gameNumber: 12,
      today: true,
      attempts: 6,
      hintsUsed: 1,
      scores: [37.5, 61, 52, 70.6, 86.7, 100],
    });
    expect(text).toBe(
      [
        share.title(12),
        share.found(share.todayWord, share.inAttempts(attemptsLabel(6)), hintsUsedLabel(1)),
        "🔵🔵🔵🟠🟡☀️",
        share.invite,
      ].join("\n")
    );
  });

  it("does not call an archive game today's word", () => {
    const text = buildShareText({
      gameNumber: 3,
      today: false,
      attempts: 4,
      hintsUsed: 0,
      scores: [40, 60, 80, 100],
    });
    expect(text.split("\n")[1]).toBe(
      share.found(share.pastWord, share.inAttempts(attemptsLabel(4)), hintsUsedLabel(0))
    );
  });

  it("celebrates a first-guess win", () => {
    const text = buildShareText({
      gameNumber: 1,
      today: true,
      attempts: 1,
      hintsUsed: 0,
      scores: [100],
    });
    expect(text.split("\n")).toEqual([
      share.title(1),
      share.found(share.todayWord, share.firstTry, hintsUsedLabel(0)),
      "☀️",
      share.inviteAfterFirstTry,
    ]);
  });

  it("keeps only the last steps of a long game", () => {
    const scores = [...Array(MAX_JOURNEY_STEPS + 4).fill(30), 100];
    const journey = buildShareText({
      gameNumber: 1,
      today: true,
      attempts: scores.length,
      hintsUsed: 0,
      scores,
    }).split("\n")[2];
    expect(journey.startsWith("… ")).toBe(true);
    expect([...journey.slice(2).matchAll(/🔵|☀️/gu)]).toHaveLength(MAX_JOURNEY_STEPS);
  });

  it("only shows the sun for the word itself", () => {
    const text = buildShareText({
      gameNumber: 1,
      today: true,
      attempts: 2,
      hintsUsed: 0,
      scores: [99.7, 100],
    });
    expect(text.split("\n")[2]).toBe("🟡☀️");
  });
});
