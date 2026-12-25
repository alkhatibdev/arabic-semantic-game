/**
 * The text a player shares after finding the word. It never contains the word
 * itself: only the game number, the effort, and one marker per guess for how
 * close it came.
 *
 *   مدار #1
 *   وصلت إلى المركز في 6 محاولات، بتلميح واحد
 *   🔵🔵🔵🟠🟡☀️
 */
import { attemptsLabel, hintsUsedLabel } from "./arabic";
import { getBand, type BandId } from "./proximity";
import { SITE_NAME } from "./site";

/** Longer games share only their last guesses, so the message stays short. */
export const MAX_JOURNEY_STEPS = 12;

/**
 * One marker per band, read the way the help screen reads the map: blue is
 * cold and far, orange then gold warm and close, and the sun is the word. An
 * emoji has only one blue, so the three blue bands share it.
 */
export const BAND_MARKER: Record<BandId, string> = {
  far: "🔵",
  distant: "🔵",
  orbit: "🔵",
  near: "🟠",
  close: "🟡",
  center: "☀️",
};

export interface ShareInput {
  gameNumber: number;
  attempts: number;
  hintsUsed: number;
  /** Every guess's score, in the order the guesses were made; the word itself is 100. */
  scores: number[];
}

export function buildShareText({ gameNumber, attempts, hintsUsed, scores }: ShareInput): string {
  const steps = scores.slice(-MAX_JOURNEY_STEPS).map((score) => BAND_MARKER[getBand(score).id]);
  const journey = (scores.length > MAX_JOURNEY_STEPS ? "… " : "") + steps.join("");

  return [
    `${SITE_NAME} #${gameNumber}`,
    `وصلت إلى المركز في ${attemptsLabel(attempts)}، ${hintsUsedLabel(hintsUsed)}`,
    journey,
  ].join("\n");
}
