"use client";

import { motion, useReducedMotion, type Transition } from "framer-motion";
import { TWEEN } from "@/lib/motion";

interface RippleProps {
  cx: number;
  cy: number;
  /** Radius the ring starts at, and the one it fades out at. */
  from: number;
  to: number;
  /** A stroke-* class: the colour of whatever made the ripple. */
  className: string;
  strokeWidth?: number;
  delay?: number;
  transition?: Transition;
}

/**
 * A ring that spreads out once and fades: where a guess landed, or the wave a
 * win sends across the map. Players who ask for less motion do not get it.
 */
export function Ripple({
  cx,
  cy,
  from,
  to,
  className,
  strokeWidth = 2,
  delay = 0,
  transition = TWEEN.ripple,
}: RippleProps) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  return (
    <motion.circle
      cx={cx}
      cy={cy}
      fill="none"
      strokeWidth={strokeWidth}
      className={className}
      initial={{ r: from, opacity: 0 }}
      animate={{ r: to, opacity: [0.9, 0] }}
      transition={{ ...transition, delay }}
    />
  );
}
