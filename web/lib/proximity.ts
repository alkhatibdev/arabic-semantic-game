/**
 * Proximity bands: the names the game gives to a score.
 *
 * A guess scores 0–100 for how close its meaning is to the secret word (see
 * docs/scoring.md for the curve). Bands turn that number into words, and pick
 * the colour a guess is drawn in. The colours are the `band-*` tokens in
 * app/globals.css; components/game/bandStyles.ts maps each band to them.
 */

import { copy } from "./copy";

export type BandId = "far" | "distant" | "orbit" | "near" | "close" | "center";

export interface Band {
  id: BandId;
  /** Name shown on chips and on the map, from lib/copy.ts. */
  label: string;
  /** Lowest score that falls in this band, inclusive. */
  min: number;
}

/** Nearest first: a score belongs to the first band whose `min` it reaches. */
export const BANDS: readonly Band[] = [
  { id: "center", label: copy.bands.center, min: 100 },
  { id: "close", label: copy.bands.close, min: 85 },
  { id: "near", label: copy.bands.near, min: 70 },
  { id: "orbit", label: copy.bands.orbit, min: 55 },
  { id: "distant", label: copy.bands.distant, min: 40 },
  { id: "far", label: copy.bands.far, min: 0 },
];

export function getBand(score: number): Band {
  return BANDS.find((band) => score >= band.min) ?? BANDS[BANDS.length - 1];
}

/**
 * The proximity scale runs from SCALE_START (an unrelated word scores about
 * 25, so everything lower sits at the far end) to 100, the word itself. The
 * map's radius and every meter use it, so a guess sits at the same point on all.
 */
export const SCALE_START = 25;

/** Where a score sits on the scale: 0 at the far end, 1 at the word itself. */
export function scalePosition(score: number): number {
  const clamped = Math.min(100, Math.max(SCALE_START, score));
  return (clamped - SCALE_START) / (100 - SCALE_START);
}

export interface ScaleSegment {
  band: Band;
  /** Scores this band covers on the scale: from (inclusive) to (exclusive). */
  from: number;
  to: number;
}

/** The bands a guess can fall in, far to near, each with its stretch of the scale. */
export const SCALE_SEGMENTS: readonly ScaleSegment[] = BANDS.slice(1)
  .reverse()
  .map((band, i, nearer) => ({
    band,
    from: Math.max(band.min, SCALE_START),
    to: nearer[i + 1]?.min ?? 100,
  }));

/** How much of a segment's cell on the meter a score fills: none below it, all of it past it. */
export function segmentFill(segment: ScaleSegment, score: number): number {
  return Math.min(1, Math.max(0, (score - segment.from) / (segment.to - segment.from)));
}

/**
 * One decimal place (71.8), and a plain 100 for the secret word itself. Any
 * other word stops at 99.9, so rounding never makes a miss look like the answer.
 */
export function formatScore(score: number): string {
  if (score >= 100) return "100";
  return Math.min(99.9, Math.round(score * 10) / 10).toFixed(1);
}
