"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { animate, useReducedMotion } from "framer-motion";
import type { StageLayout } from "@/hooks/useStageLayout";
import { SPRING } from "@/lib/motion";
import type { Orbit } from "@/lib/orbit";

interface Fit {
  orbit: Orbit;
  width: number;
  height: number;
}

function sameOrbit(a: Orbit, b: Orbit): boolean {
  return a.cx === b.cx && a.cy === b.cy && a.radius === b.radius;
}

/**
 * Keeps the map from jumping when it re-centres. The map fits itself into the
 * space the controls leave, so when they change size (a hint wraps onto a
 * second line, the result card replaces the word field) it is redrawn at a new
 * centre and size. This moves and scales `element` from where the old fit drew
 * the map, then lets it glide into the new one.
 *
 * When the screen itself changes size (a phone turns, the keyboard opens, a
 * window is resized), the map follows straight away: gliding after every step
 * of a resize would only lag behind it.
 *
 * Give `element` its transform-origin at the orbit's centre, so the scale
 * happens about the word.
 */
export function useMapGlide(
  element: RefObject<HTMLElement | null>,
  layout: StageLayout | null,
  orbit: Orbit | null
) {
  const previous = useRef<Fit | null>(null);
  const reduceMotion = useReducedMotion();

  // A layout effect, so the map is moved back before the new fit is painted.
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current =
      layout && orbit ? { orbit, width: layout.width, height: layout.height } : null;

    const node = element.current;
    if (!before || !layout || !orbit || !node || reduceMotion || orbit.radius === 0) return;
    const resized = before.width !== layout.width || before.height !== layout.height;
    if (resized || sameOrbit(before.orbit, orbit)) return;

    const controls = animate(
      node,
      {
        x: [before.orbit.cx - orbit.cx, 0],
        y: [before.orbit.cy - orbit.cy, 0],
        scale: [before.orbit.radius / orbit.radius, 1],
      },
      SPRING.glide
    );
    // Interrupted by the next change: finish this glide, so that one starts from rest.
    return () => controls.complete();
  }, [element, layout, orbit, reduceMotion]);
}
