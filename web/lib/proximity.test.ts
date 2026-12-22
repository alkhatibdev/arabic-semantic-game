import { describe, expect, it } from "vitest";
import {
  BANDS,
  SCALE_SEGMENTS,
  formatScore,
  getBand,
  scalePosition,
  segmentFill,
} from "./proximity";

describe("getBand", () => {
  it.each([
    [100, "center"],
    [99.9, "close"],
    [85, "close"],
    [84.9, "near"],
    [70, "near"],
    [69.9, "orbit"],
    [55, "orbit"],
    [54.9, "distant"],
    [40, "distant"],
    [39.9, "far"],
    [0, "far"],
    [-3, "far"],
  ])("puts %d in %s", (score, band) => {
    expect(getBand(score).id).toBe(band);
  });

  it("lists bands nearest first, so the first match wins", () => {
    const mins = BANDS.map((band) => band.min);
    expect(mins).toEqual([...mins].sort((a, b) => b - a));
  });
});

describe("formatScore", () => {
  it("shows one decimal place", () => {
    expect(formatScore(71.84)).toBe("71.8");
    expect(formatScore(60)).toBe("60.0");
    expect(formatScore(0)).toBe("0.0");
  });

  it("shows the word itself as a plain 100", () => {
    expect(formatScore(100)).toBe("100");
  });

  it("never rounds a miss up to 100", () => {
    expect(formatScore(99.97)).toBe("99.9");
  });
});

describe("the proximity scale", () => {
  it("runs from an unrelated word to the word itself", () => {
    expect(scalePosition(25)).toBe(0);
    expect(scalePosition(3)).toBe(0);
    expect(scalePosition(62.5)).toBe(0.5);
    expect(scalePosition(100)).toBe(1);
  });

  it("gives each guess band an equal stretch, far to near", () => {
    expect(SCALE_SEGMENTS.map((s) => [s.band.id, s.from, s.to])).toEqual([
      ["far", 25, 40],
      ["distant", 40, 55],
      ["orbit", 55, 70],
      ["near", 70, 85],
      ["close", 85, 100],
    ]);
  });

  it("fills each cell of the meter up to the score, and the cells before it fully", () => {
    const [far, distant, orbit] = SCALE_SEGMENTS;
    expect(segmentFill(far, 47.5)).toBe(1);
    expect(segmentFill(distant, 47.5)).toBe(0.5);
    expect(segmentFill(orbit, 47.5)).toBe(0);
    expect(segmentFill(far, 3)).toBe(0);
  });
});
