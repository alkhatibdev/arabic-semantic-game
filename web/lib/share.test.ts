import { describe, expect, it } from "vitest";
import { MAX_JOURNEY_STEPS, buildShareText } from "./share";

describe("buildShareText", () => {
  it("gives the game, the effort and the journey", () => {
    const text = buildShareText({
      gameNumber: 12,
      attempts: 6,
      hintsUsed: 1,
      scores: [37.5, 61, 60.5, 70.6, 71.8, 100],
    });
    expect(text).toBe(
      [
        "مدار #12",
        "وصلت إلى المركز في 6 محاولات، بتلميح واحد",
        "38 · 61 · 61 · 71 · 72 · 100",
      ].join("\n")
    );
  });

  it("keeps only the last steps of a long game", () => {
    const scores = Array.from({ length: MAX_JOURNEY_STEPS + 4 }, (_, i) => 30 + i);
    const journey = buildShareText({ gameNumber: 1, attempts: scores.length, hintsUsed: 0, scores })
      .split("\n")
      .at(-1)!;
    expect(journey.startsWith("… ")).toBe(true);
    expect(journey.split(" · ")).toHaveLength(MAX_JOURNEY_STEPS);
  });

  it("only shows 100 for the word itself", () => {
    const text = buildShareText({ gameNumber: 1, attempts: 2, hintsUsed: 0, scores: [99.7, 100] });
    expect(text.endsWith("99 · 100")).toBe(true);
  });
});
