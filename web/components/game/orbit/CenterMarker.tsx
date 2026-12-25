"use client";

import { AnimatePresence, motion } from "framer-motion";
import { cx } from "@/lib/cx";
import type { Outcome } from "@/lib/game";
import { SPRING, TWEEN } from "@/lib/motion";
import type { Orbit } from "@/lib/orbit";
import { Ripple } from "./Ripple";

export interface MarkerSize {
  width: number;
  height: number;
}

/**
 * Below this outer-ring radius (px), as on phones, the "؟" is drawn smaller:
 * full size, it all but fills the innermost ring. The word keeps its size, to
 * stay easy to read.
 */
const SMALL_MAP_RADIUS = 200;

/** The centre is a "؟" while playing, and the secret word once the game is over. */
export function markerSize(
  outcome: Outcome,
  word: string | undefined,
  scale: number,
  mapRadius: number
): MarkerSize {
  if (outcome === "playing" || !word) {
    const side = (mapRadius < SMALL_MAP_RADIUS ? 32 : 44) * scale;
    return { width: side, height: side };
  }
  return { width: Math.max(88, 40 + word.length * 13) * scale, height: 44 * scale };
}

/** Rings in a win's wave, and the seconds between them. */
const WAVE_RINGS = 3;
const WAVE_GAP = 0.28;

interface CenterMarkerProps {
  orbit: Orbit;
  outcome: Outcome;
  word?: string;
  size: MarkerSize;
  scale: number;
  /** Seconds before a win's wave sets off. */
  waveDelay: number;
}

/**
 * The word at the centre of the map. While the game is on it is a "؟" with
 * two rings pulsing out from it. When the game ends the "؟" gives way to the
 * word; a win also sends a wave of gold rings out across the whole map.
 */
export function CenterMarker({ orbit, outcome, word, size, scale, waveDelay }: CenterMarkerProps) {
  const { cx: x, cy: y } = orbit;
  const finished = outcome !== "playing" && word;
  const radius = size.height / 2;
  const ledge = 4 * scale;

  return (
    <g>
      {outcome !== "gave_up" && (
        <>
          <circle
            cx={x}
            cy={y}
            r={radius + 6 * scale}
            fill="none"
            strokeWidth={2}
            opacity={0.35}
            className="orbit-pulse stroke-band-close"
          />
          <circle
            cx={x}
            cy={y}
            r={radius + 6 * scale}
            fill="none"
            strokeWidth={2}
            opacity={0.2}
            className="orbit-pulse orbit-pulse-late stroke-band-close"
          />
        </>
      )}

      {outcome === "won" &&
        Array.from({ length: WAVE_RINGS }, (_, i) => (
          <Ripple
            key={i}
            cx={x}
            cy={y}
            from={size.width / 2}
            to={orbit.radius * 1.3}
            strokeWidth={3 - i * 0.75}
            className="stroke-band-close"
            delay={waveDelay + i * WAVE_GAP}
            transition={TWEEN.wave}
          />
        ))}

      <AnimatePresence mode="wait">
        <motion.g
          key={finished ? "word" : "question"}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0, transition: TWEEN.fade }}
          transition={SPRING.pop}
        >
          <rect
            x={x - size.width / 2}
            y={y - radius + ledge}
            width={size.width}
            height={size.height}
            rx={radius}
            className="fill-lapis"
          />
          <rect
            x={x - size.width / 2}
            y={y - radius}
            width={size.width}
            height={size.height}
            rx={radius}
            strokeWidth={3}
            className={cx("stroke-ink", outcome === "won" ? "fill-gold" : "fill-paper")}
          />
          <text
            x={x}
            y={y}
            dominantBaseline="central"
            textAnchor="middle"
            fontSize={size.height / 2}
            fontWeight={700}
            className="fill-ink"
          >
            {finished ? word : "؟"}
          </text>
        </motion.g>
      </AnimatePresence>
    </g>
  );
}
