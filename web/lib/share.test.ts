import { describe, expect, it } from "vitest";
import { MAX_JOURNEY_STEPS, buildShareText } from "./share";

describe("buildShareText", () => {
  it("gives the game, the effort and a marker per guess", () => {
    const text = buildShareText({
      gameNumber: 12,
      attempts: 6,
      hintsUsed: 1,
      scores: [37.5, 61, 52, 70.6, 86.7, 100],
    });
    expect(text).toBe(
      ["مدار #12", "وصلت إلى المركز في 6 محاولات، بتلميح واحد", "🔵🔵🔵🟠🟡☀️"].join("\n")
    );
  });

  it("keeps only the last steps of a long game", () => {
    const scores = [...Array(MAX_JOURNEY_STEPS + 4).fill(30), 100];
    const journey = buildShareText({ gameNumber: 1, attempts: scores.length, hintsUsed: 0, scores })
      .split("\n")
      .at(-1)!;
    expect(journey.startsWith("… ")).toBe(true);
    expect([...journey.slice(2).matchAll(/🔵|☀️/gu)]).toHaveLength(MAX_JOURNEY_STEPS);
  });

  it("only shows the sun for the word itself", () => {
    const text = buildShareText({ gameNumber: 1, attempts: 2, hintsUsed: 0, scores: [99.7, 100] });
    expect(text.endsWith("🟡☀️")).toBe(true);
  });
});
