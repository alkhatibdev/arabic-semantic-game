/**
 * What the game says while a hint is on its way.
 *
 * Most hints arrive at once: they were written earlier, by people or for
 * another player. When a word has run out of them, a new one is written there
 * and then, and that can take a few minutes. A message that never changes
 * makes the game look stuck, so the message moves on as the wait goes on.
 * None of it promises when the wait will end: the web app cannot know.
 */
import { copy } from "./copy";

/** Seconds into the wait at which each message in copy.hints.waiting takes over. */
export const WAIT_STAGES = [0, 5, 15, 30, 60, 120];

/** Seconds into the wait after which copy.hints.keepGuessing shows. */
export const LONG_WAIT = 15;

export interface HintWait {
  /** What is happening, from copy.hints.waiting. */
  message: string;
  /** Long enough to say the player can keep guessing meanwhile. */
  long: boolean;
}

export function describeHintWait(elapsedMs: number): HintWait {
  const seconds = Math.max(0, Math.floor(elapsedMs / 1000));
  const stage = WAIT_STAGES.findLastIndex((start) => seconds >= start);
  return {
    message: copy.hints.waiting[stage],
    long: seconds >= LONG_WAIT,
  };
}
