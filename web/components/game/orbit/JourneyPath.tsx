"use client";

import { motion } from "framer-motion";
import { TWEEN } from "@/lib/motion";
import { bestSoFar, type Orbit, type Planet } from "@/lib/orbit";

/** There is one map on the page, so the mask can have a fixed id. */
const MASK_ID = "journey-reveal";

/**
 * Once the game is over: the route to the word, through each guess that came
 * closer than all before it, ending at the centre. Every guess in turn would
 * scribble across the map, since each lands far round the circle from the
 * last; this route only ever closes in. It draws itself from the first guess
 * to the centre. The route is dashed, so a solid copy of it in a mask does the
 * drawing.
 */
export function JourneyPath({
  planets,
  orbit,
  delay,
}: {
  planets: Planet[];
  orbit: Orbit;
  /** Seconds before it starts drawing. */
  delay: number;
}) {
  const points = [
    ...bestSoFar(planets).map((p) => `${p.x},${p.y}`),
    `${orbit.cx},${orbit.cy}`,
  ].join(" ");
  return (
    <g>
      <mask id={MASK_ID} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
        <motion.polyline
          points={points}
          fill="none"
          stroke="white"
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ ...TWEEN.journey, delay }}
        />
      </mask>
      <polyline
        points={points}
        fill="none"
        className="stroke-band-close"
        strokeOpacity={0.5}
        strokeWidth={1.5}
        strokeDasharray="3 5"
        strokeLinecap="round"
        mask={`url(#${MASK_ID})`}
      />
    </g>
  );
}
