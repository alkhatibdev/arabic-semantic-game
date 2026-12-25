import { motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { scoreOf } from "@/lib/game";
import { SPRING, pop } from "@/lib/motion";
import { formatScore, getBand } from "@/lib/proximity";
import type { Guess } from "@/types/game";
import { BAND_BG } from "./bandStyles";
import { ProximityMeter } from "./ProximityMeter";
import { copy } from "@/lib/copy";

interface GuessRowProps {
  guess: Guess;
  /** Rank by score, or the attempt number, depending on how the list is sorted. */
  number: number;
  isLatest: boolean;
}

/**
 * One guess: its number, its band's colour, the word, and how near it came.
 * Render it inside <AnimatePresence> in a list, so it can slide in when new
 * and glide to its new place when the order changes.
 */
export function GuessRow({ guess, number, isLatest }: GuessRowProps) {
  const score = scoreOf(guess);
  const band = getBand(score);

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={SPRING.layout}
      className={cx(
        "flex h-[52px] shrink-0 items-center gap-3 rounded-xl px-3 transition-colors duration-500",
        isLatest && "bg-surface-raised"
      )}
    >
      <span className="w-5 shrink-0 text-xs font-semibold text-muted tabular-nums">{number}</span>
      <span
        aria-hidden="true"
        className={cx("size-3 shrink-0 rounded-full border-2 border-paper", BAND_BG[band.id])}
      />
      <span className="min-w-0 truncate text-base font-bold">{guess.word}</span>
      {isLatest && (
        <motion.span
          {...pop(0.2)}
          className="shrink-0 rounded-full border-[1.5px] border-paper px-1.5 text-[11px] leading-4 font-semibold"
        >
          {copy.guesses.newest}
        </motion.span>
      )}
      <span className="sr-only">، {band.label}</span>
      <ProximityMeter score={score} size="sm" className="ms-auto w-20 shrink-0" />
      <span className="w-10 shrink-0 text-end text-base font-bold tabular-nums">
        {formatScore(score)}
      </span>
    </motion.li>
  );
}
