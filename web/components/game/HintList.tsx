"use client";

import { AnimatePresence, motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { SPRING, pop } from "@/lib/motion";
import type { WodHint } from "@/types/game";

/**
 * The hints revealed so far, numbered in the order they were given. A new
 * hint opens up in place, so the content below it moves down rather than
 * jumping. With no hints the list is empty and takes no space.
 */
export function HintList({ hints, className }: { hints: WodHint[]; className?: string }) {
  return (
    <ol className={cx("flex flex-col empty:hidden", className)}>
      {/* Hints already there when the list opens just appear. */}
      <AnimatePresence initial={false}>
        {hints.map((hint, index) => (
          <motion.li
            key={hint.hint_order}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={SPRING.panel}
            className="overflow-hidden"
          >
            {/* Spacing lives inside the row, so it opens up with it. */}
            <div className={cx("flex items-start gap-2.5", index > 0 && "pt-2.5")}>
              <motion.span
                {...pop(0.1)}
                className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 border-ink bg-gold text-xs font-bold text-ink tabular-nums"
              >
                {hint.hint_order}
              </motion.span>
              <span className="text-[15px] leading-relaxed font-semibold">{hint.hint_text}</span>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
