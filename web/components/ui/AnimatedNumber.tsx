"use client";

import { motion, useTransform } from "framer-motion";
import { useTween } from "@/hooks/useTween";

interface AnimatedNumberProps {
  value: number;
  /** Turns the number into text. Pass a function defined outside the component, such as formatScore. */
  format: (value: number) => string;
  /** Where to count from when it first appears. Defaults to `value`: no count on mount. */
  from?: number;
  className?: string;
}

/**
 * A number that counts to each new value instead of snapping to it. Screen
 * readers only ever hear the final value.
 */
export function AnimatedNumber({ value, format, from, className }: AnimatedNumberProps) {
  const tweened = useTween(value, { from });
  const text = useTransform(tweened, format);

  return (
    <span className={className}>
      <motion.span aria-hidden="true">{text}</motion.span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
