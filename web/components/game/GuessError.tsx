"use client";

import { AnimatePresence, motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { TWEEN } from "@/lib/motion";

interface GuessErrorProps {
  /** Give the same id to GuessForm's errorId, so the field is described by it. */
  id: string;
  error: string | null;
  /** Position it: it floats, so showing it never moves the controls or the map. */
  className?: string;
}

/**
 * Why the last guess did not go through, in a banner that rises into view and
 * stays until the player edits the word. GameScreen hangs it above the whole
 * stack of controls, so on phones it sits over the map rather than over the
 * drawer's buttons.
 */
export function GuessError({ id, error, className }: GuessErrorProps) {
  return (
    <AnimatePresence>
      {error && (
        <motion.p
          id={id}
          role="alert"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={TWEEN.fade}
          className={cx(
            "rounded-xl border-2 border-ink bg-coral px-3 py-2 text-sm font-semibold text-ink",
            className
          )}
        >
          {error}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
