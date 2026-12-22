"use client";

import { useState } from "react";
import { motion, useTransform } from "framer-motion";
import { useTween } from "@/hooks/useTween";
import { cx } from "@/lib/cx";
import { TWEEN } from "@/lib/motion";
import { flightOffset, type Orbit, type Planet, type Point } from "@/lib/orbit";
import { BAND_FILL } from "../bandStyles";

/** What a flight needs to know about where it is going. */
export type FlightTarget = Pick<
  Planet,
  "id" | "x" | "y" | "angle" | "distance" | "band" | "dotRadius"
>;

interface PlanetFlightProps {
  target: FlightTarget;
  orbit: Orbit;
  /** The button the guess was sent with. Without one it comes in from beyond the outer ring. */
  from?: Point;
  /** Seconds before it sets off. */
  delay?: number;
  onLand: (id: number) => void;
}

/**
 * A guess on its way to the map, drawn as the planet it will become and
 * moving along the path flightOffset in lib/orbit.ts gives it. When it lands
 * it reports so, and the map draws the planet in its place.
 */
export function PlanetFlight({ target, orbit, from, delay = 0, onLand }: PlanetFlightProps) {
  // Keep the start it set off from, even if the screen changes under it.
  const [start] = useState(from);
  const progress = useTween(1, {
    from: 0,
    delay,
    transition: TWEEN.flight,
    onComplete: () => onLand(target.id),
  });
  const x = useTransform(progress, (p) => flightOffset(target, orbit, p, start).x);
  const y = useTransform(progress, (p) => flightOffset(target, orbit, p, start).y);
  const opacity = useTransform(progress, [0, 0.1], [0, 1]);

  return (
    <motion.circle
      cx={target.x}
      cy={target.y}
      r={target.dotRadius}
      className={cx(BAND_FILL[target.band], "stroke-paper")}
      strokeWidth={2.5}
      style={{ x, y, opacity }}
    />
  );
}
