"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ENTRANCE, SPRING, TWEEN, stagger } from "@/lib/motion";
import { BAND_RINGS, ZONE_NAME, type Orbit, type ZoneName } from "@/lib/orbit";
import { BAND_STROKE } from "../bandStyles";
import { STARS, STAR_TILE } from "./stars";

/** The sky's glow reaches this many outer-ring radii from the centre. */
const GLOW_REACH = 2.07;

/**
 * Rings from the centre outwards. Each band boundary takes the colour of the
 * band inside it, so the map warms up towards the word just like the meter:
 * gold inside 85, orange inside 70, then blues out to the edge.
 */
const RINGS: { fraction: number; stroke: string; opacity: number; dash?: string }[] = [
  ...BAND_RINGS.map(({ band, fraction }) => ({
    fraction,
    stroke: BAND_STROKE[band],
    opacity: band === "close" || band === "near" ? 0.75 : 0.5,
  })),
  // The edge (25 points: an unrelated word), then two rings that only decorate.
  { fraction: 1, stroke: BAND_STROKE.far, opacity: 0.5, dash: "2 6" },
  { fraction: 1.25, stroke: "stroke-paper", opacity: 0.08, dash: "1 8" },
  { fraction: 1.54, stroke: "stroke-paper", opacity: 0.06, dash: "1 10" },
];

interface SkyProps {
  orbit: Orbit;
  scale: number;
  /** The zone names to write; see visibleZoneNames in lib/orbit.ts. */
  zoneNames: ZoneName[];
}

/**
 * Everything on the map that is not a guess: the one glow, the stars, a ring
 * at each band boundary and the names of the zones between them. When the map
 * first appears the sky fades up and the rings open from the centre outwards.
 */
export function Sky({ orbit, scale, zoneNames }: SkyProps) {
  return (
    <>
      <SkyDefs />
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
        <circle cx={orbit.cx} cy={orbit.cy} r={orbit.radius * GLOW_REACH} fill="url(#orbit-glow)" />
        <rect width="100%" height="100%" fill="url(#orbit-stars)" />
      </motion.g>
      <Rings orbit={orbit} />
      <ZoneNames names={zoneNames} scale={scale} />
    </>
  );
}

function SkyDefs() {
  return (
    <defs>
      {/* The only light in the scene: one glow behind the centre of the map. */}
      <radialGradient id="orbit-glow">
        <stop offset="0" style={{ stopColor: "var(--color-sky-center)" }} />
        <stop offset="0.4" style={{ stopColor: "var(--color-sky)" }} />
        <stop offset="1" style={{ stopColor: "var(--color-sky-edge)" }} />
      </radialGradient>
      <pattern
        id="orbit-stars"
        width={STAR_TILE.width}
        height={STAR_TILE.height}
        patternUnits="userSpaceOnUse"
      >
        {STARS.map((star, i) => (
          <circle
            key={i}
            cx={star.x}
            cy={star.y}
            r={star.r}
            opacity={star.opacity}
            className="fill-paper"
          />
        ))}
      </pattern>
    </defs>
  );
}

function Rings({ orbit }: { orbit: Orbit }) {
  return (
    <g fill="none" strokeWidth="1.5">
      {RINGS.map((ring, i) => (
        <motion.circle
          key={ring.fraction}
          cx={orbit.cx}
          cy={orbit.cy}
          r={ring.fraction * orbit.radius}
          className={ring.stroke}
          strokeOpacity={ring.opacity}
          strokeDasharray={ring.dash}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING.panel, delay: stagger(i, ENTRANCE.map) }}
        />
      ))}
    </g>
  );
}

/** The zone names, each fading out when a guess lands on it. */
function ZoneNames({ names, scale }: { names: ZoneName[]; scale: number }) {
  return (
    <motion.g
      className="fill-muted"
      fontSize={ZONE_NAME.fontSize * scale}
      fontWeight={500}
      textAnchor="middle"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: stagger(RINGS.length, ENTRANCE.map) }}
    >
      <AnimatePresence initial={false}>
        {names.map((name) => (
          <motion.text
            key={name.band}
            x={name.box.x + name.box.width / 2}
            y={name.box.y + name.box.height / 2}
            dominantBaseline="central"
            exit={{ opacity: 0, transition: TWEEN.fade }}
          >
            {name.label}
          </motion.text>
        ))}
      </AnimatePresence>
    </motion.g>
  );
}
