"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cx } from "@/lib/cx";

/**
 * The raised panel used for drawers, side panels and dialogs. It takes
 * framer-motion's props too, so a card can rise into place: <Card {...rise()} />.
 */
export function Card({ className, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      className={cx(
        "rounded-[22px] border-[2.5px] border-ink bg-surface text-paper shadow-ledge",
        className
      )}
      {...props}
    />
  );
}
