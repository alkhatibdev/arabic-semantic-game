/**
 * The text a player shares after finding the word. It never contains the word
 * itself: only the game number, the effort, and the scores along the way.
 *
 *   مدار #1
 *   وصلت إلى المركز في 6 محاولات، بتلميح واحد
 *   37 · 61 · 60 · 71 · 72 · 100
 */
import { attemptsLabel, hintsUsedLabel } from "./arabic";
import { SITE_NAME } from "./site";

/** Longer games share only their last scores, so the message stays short. */
export const MAX_JOURNEY_STEPS = 8;

export interface ShareInput {
  gameNumber: number;
  attempts: number;
  hintsUsed: number;
  /** Every guess's score, in the order the guesses were made; the word itself is 100. */
  scores: number[];
}

/** Whole numbers; only the word itself reaches 100. */
function roundScore(score: number): string {
  return score >= 100 ? "100" : String(Math.min(99, Math.round(score)));
}

export function buildShareText({ gameNumber, attempts, hintsUsed, scores }: ShareInput): string {
  const steps = scores.slice(-MAX_JOURNEY_STEPS).map(roundScore);
  const journey = (scores.length > MAX_JOURNEY_STEPS ? "… " : "") + steps.join(" · ");

  return [
    `${SITE_NAME} #${gameNumber}`,
    `وصلت إلى المركز في ${attemptsLabel(attempts)}، ${hintsUsedLabel(hintsUsed)}`,
    journey,
  ].join("\n");
}
