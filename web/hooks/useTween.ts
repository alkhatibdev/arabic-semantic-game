"use client";

import { useEffect, useEffectEvent } from "react";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  type MotionValue,
  type ValueAnimationTransition,
} from "framer-motion";
import { TWEEN } from "@/lib/motion";

interface TweenOptions {
  /** Where to start on mount. Defaults to the target, so nothing moves until it changes. */
  from?: number;
  /** Seconds to wait before each animation. */
  delay?: number;
  /** One of the TWEEN tokens in lib/motion.ts. Pass a constant, not a new object each render. */
  transition?: ValueAnimationTransition<number>;
  /** Called each time the value reaches its target. */
  onComplete?: () => void;
}

/**
 * A number that eases to `target` whenever it changes, as a framer-motion
 * value: give it to a motion element's style, or derive others from it with
 * useTransform. Counting scores, filling meters and flying guesses all use it.
 *
 * With reduced motion it jumps straight to the target.
 */
export function useTween(
  target: number,
  { from = target, delay = 0, transition = TWEEN.count, onComplete }: TweenOptions = {}
): MotionValue<number> {
  const value = useMotionValue(from);
  const reduceMotion = useReducedMotion();
  const complete = useEffectEvent(() => onComplete?.());

  useEffect(() => {
    if (reduceMotion) {
      value.jump(target);
      complete();
      return;
    }
    const controls = animate(value, target, { ...transition, delay, onComplete: complete });
    return () => controls.stop();
  }, [value, target, delay, transition, reduceMotion]);

  return value;
}
