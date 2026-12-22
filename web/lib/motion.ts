/**
 * Motion tokens. Every spring, duration and delay that framer-motion runs
 * comes from here, the way every colour comes from app/globals.css. (Hover and
 * press feedback are plain CSS transitions, set on the element.)
 *
 * Motion in مدار explains what just happened; it does not decorate. A guess
 * spirals in from beyond the map's edge and settles at its distance, so the
 * nearer it is, the further it travels. The meter fills up to the new best, a
 * list makes room for the new row, a win sends a wave out from the word.
 * Between events the screen is still, apart from the slow pulse around the
 * word.
 *
 * Players who ask their system for less motion get fades instead of movement:
 * components/Providers.tsx tells framer-motion so, and hooks/useTween.ts and
 * the one-off ripples check for it themselves.
 */
import type { Transition } from "framer-motion";
import type { Outcome } from "./game";

/** Decelerates hard into place: things arrive fast and settle gently. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/**
 * Slows down evenly to a stop. For flights: a harder curve looks settled long
 * before it ends, and the landing (ripple, label, the word) would lag behind.
 */
export const EASE_OUT_EVEN = [0.5, 1, 0.89, 1] as const;

/** Springs, by what they move. */
export const SPRING = {
  /** Cards, sheets and controls: settles quickly, with no visible bounce. */
  panel: { type: "spring", stiffness: 380, damping: 32 },
  /** Small things appearing: chips, badges, the marker at the centre. */
  pop: { type: "spring", stiffness: 500, damping: 22 },
  /** Rows changing place in a list, and the sort switch's pill. */
  layout: { type: "spring", stiffness: 520, damping: 42 },
  /** The map re-fitting itself when the controls around it change size. */
  glide: { type: "spring", stiffness: 240, damping: 32 },
} satisfies Record<string, Transition>;

/** Tweens, by what they show. */
export const TWEEN = {
  /** Fades, and content swapping in place. */
  fade: { duration: 0.18, ease: "easeOut" },
  /** A number counting to its new value, and the meter filling with it. */
  count: { duration: 0.9, ease: EASE_OUT },
  /** A guess's flight from the word field (or, on opening, the map's edge) to its orbit. */
  flight: { duration: 0.85, ease: EASE_OUT_EVEN },
  /** A ring rippling out once where a guess landed. */
  ripple: { duration: 1.1, ease: "easeOut" },
  /** The rings a win sends out from the word, across the whole map. */
  wave: { duration: 1.6, ease: "easeOut" },
  /** The route of the guesses drawing itself towards the word. */
  journey: { duration: 1.6, ease: "easeInOut" },
  /** A rejected guess: the field shakes its head. */
  shake: { duration: 0.4, ease: "easeOut" },
} satisfies Record<string, Transition>;

/**
 * Opening a game, in seconds from when the screen appears. The map opens from
 * the centre outwards, then the guesses fly in; the controls rise alongside.
 */
export const ENTRANCE = {
  /** The sky and its rings. */
  map: 0,
  /** The first guess sets off once the rings are open. */
  planets: 0.35,
  /** Cards and controls around the map. */
  panels: 0.1,
  /** The result, once a game ends during the visit: after the word appears. */
  result: 0.6,
  /** Gap between one item and the next in a staggered group. */
  step: 0.05,
  /** Latest a staggered item may start after the first, so long lists do not drag. */
  maxStagger: 0.8,
};

/** Delay for the `index`-th item of a staggered group that starts at `start`. */
export function stagger(index: number, start = 0): number {
  return start + Math.min(index * ENTRANCE.step, ENTRANCE.maxStagger);
}

/**
 * Seconds before the result rises in. Opening a finished game, it comes with
 * the other panels (`opening`). Finishing one, it waits for the word to appear
 * at the centre, which a win only does once the winning guess has flown there.
 */
export function resultDelay(outcome: Outcome, justFinished: boolean, opening = ENTRANCE.panels) {
  if (!justFinished) return opening;
  return ENTRANCE.result + (outcome === "won" ? TWEEN.flight.duration : 0);
}

/** Props for something that rises into place when it first appears. */
export function rise(delay = 0) {
  return {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { ...SPRING.panel, delay },
  };
}

/** Props for something that pops into place when it first appears. */
export function pop(delay = 0) {
  return {
    initial: { opacity: 0, scale: 0.6 },
    animate: { opacity: 1, scale: 1 },
    transition: { ...SPRING.pop, delay },
  };
}
