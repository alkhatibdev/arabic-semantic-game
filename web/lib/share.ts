/**
 * The text a player shares after finding the word. Most people who read it
 * have never played, so it says what the game is and ends with an invitation.
 * The words are in lib/copy.ts. It never contains the word itself: only the game number, the effort, and one
 * marker per guess for how close it came.
 *
 *   مدار #1 · خمّن الكلمة العربية من معناها
 *   وجدتُ كلمة اليوم في 6 محاولات، بتلميح واحد.
 *   🔵🔵🔵🟠🟡☀️
 *   هل تجدها في محاولات أقل؟
 */
import { attemptsLabel, hintsUsedLabel } from "./arabic";
import { getBand, type BandId } from "./proximity";
import { copy } from "./copy";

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
  /** Today's word, rather than one played from the archive. */
  today: boolean;
  attempts: number;
  hintsUsed: number;
  /** Every guess's score, in the order the guesses were made; the word itself is 100. */
  scores: number[];
}

export function buildShareText({
  gameNumber,
  today,
  attempts,
  hintsUsed,
  scores,
}: ShareInput): string {
  const steps = scores.slice(-MAX_JOURNEY_STEPS).map((score) => BAND_MARKER[getBand(score).id]);
  const journey = (scores.length > MAX_JOURNEY_STEPS ? "… " : "") + steps.join("");
  const { share } = copy;
  const word = today ? share.todayWord : share.pastWord;
  const effort = attempts === 1 ? share.firstTry : share.inAttempts(attemptsLabel(attempts));

  return [
    share.title(gameNumber),
    share.found(word, effort, hintsUsedLabel(hintsUsed)),
    journey,
    attempts === 1 ? share.inviteAfterFirstTry : share.invite,
  ].join("\n");
}
