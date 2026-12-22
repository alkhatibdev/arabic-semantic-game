"use client";

import { motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { pop } from "@/lib/motion";
import { HALO, type Planet } from "@/lib/orbit";
import { BAND_FILL, BAND_STROKE } from "../bandStyles";
import { Ripple } from "./Ripple";

interface OrbitPlanetProps {
  planet: Planet;
  scale: number;
  /** The latest guess: it ripples as it lands, and keeps a halo. */
  highlighted: boolean;
}

/**
 * One guess, settled in its orbit. The map draws it once its flight (see
 * PlanetFlight) has landed, so the latest guess's ripple marks the landing.
 */
export function OrbitPlanet({ planet, scale, highlighted }: OrbitPlanetProps) {
  const halo = planet.dotRadius + HALO * scale;

  return (
    <g>
      {highlighted && (
        <>
          <Ripple
            cx={planet.x}
            cy={planet.y}
            from={planet.dotRadius}
            to={halo + 26 * scale}
            className={BAND_STROKE[planet.band]}
          />
          <motion.circle
            cx={planet.x}
            cy={planet.y}
            r={halo}
            fill="none"
            className={BAND_STROKE[planet.band]}
            strokeOpacity={0.7}
            strokeWidth={2}
            {...pop()}
          />
        </>
      )}
      <circle
        cx={planet.x}
        cy={planet.y}
        r={planet.dotRadius}
        className={cx(BAND_FILL[planet.band], "stroke-paper")}
        strokeWidth={2.5}
      />
    </g>
  );
}
