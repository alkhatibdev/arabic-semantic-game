"use client";

import { AnimatePresence, motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { SPRING } from "@/lib/motion";

/**
 * A count that rolls over when it changes: the new number drops in from above
 * as the old one falls away. For counts that step by one, like attempts.
 */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cx("relative inline-flex overflow-hidden", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "-100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={SPRING.pop}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
