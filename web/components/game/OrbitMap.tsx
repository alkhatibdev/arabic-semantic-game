"use client";

import { useMemo, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { StageLayout } from "@/hooks/useStageLayout";
import { cx } from "@/lib/cx";
import type { Outcome } from "@/lib/game";
import {
  BAND_RINGS,
  HALO,
  LABEL,
  LABEL_ORIGIN,
  ZONE_LABELS,
  fitOrbit,
  layoutPlanets,
  type LabelPlacement,
  type Orbit,
  type Planet,
} from "@/lib/orbit";
import { formatScore, getBand } from "@/lib/proximity";
import type { Guess } from "@/types/game";
import { BAND_FILL, BAND_STROKE } from "./bandStyles";
import { STARS, STAR_TILE } from "./stars";

/** At or above this width (px) the map is drawn larger, as on a desktop. */
const WIDE_SCREEN = 1024;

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

interface OrbitMapProps {
  /** Where the free stage sits on screen; nothing is drawn until it is measured. */
  layout: StageLayout | null;
  /** The player's guesses, oldest first. A correct guess becomes the centre, not a planet. */
  guesses: Guess[];
  latestId?: number;
  outcome: Outcome;
  targetWord?: string;
  /** Per-challenge rotation; see seedFromDate in lib/orbit.ts. */
  seed: number;
  className?: string;
}

/**
 * The map behind the game: the secret word at the centre, each guess a planet
 * whose distance shows how close its meaning is. It fills the whole screen
 * behind the controls and centres itself in the free stage between them.
 */
export function OrbitMap({
  layout,
  guesses,
  latestId,
  outcome,
  targetWord,
  seed,
  className,
}: OrbitMapProps) {
  const scene = useMemo(() => {
    if (!layout) return null;
    const scale = layout.width >= WIDE_SCREEN ? 1.17 : 1;
    const orbit = fitOrbit(layout.stage, 14 * scale, 360);
    const marker = markerSize(outcome, targetWord, scale);
    const highlightId = outcome === "playing" ? latestId : undefined;
    const planets = layoutPlanets(
      guesses
        .filter((guess) => !guess.is_correct)
        .map((guess) => ({ id: guess.id, word: guess.word, score: guess.similarity_score })),
      orbit,
      {
        seed,
        bounds: layout.stage,
        scale,
        maxLabels: scale > 1 ? 10 : 6,
        highlightId,
        centerClearance: { x: marker.width / 2 + 6, y: marker.height / 2 + 6 },
      }
    );
    return { scale, orbit, marker, planets, highlightId };
  }, [layout, guesses, latestId, outcome, targetWord, seed]);

  return (
    <div
      role="img"
      aria-label={describeMap(guesses, outcome, targetWord)}
      className={cx("pointer-events-none overflow-hidden", className)}
    >
      {layout && scene && (
        <>
          <svg width={layout.width} height={layout.height} className="absolute inset-0 block">
            <SkyDefs />
            <circle
              cx={scene.orbit.cx}
              cy={scene.orbit.cy}
              r={scene.orbit.radius * GLOW_REACH}
              fill="url(#orbit-glow)"
            />
            <rect width="100%" height="100%" fill="url(#orbit-stars)" />
            <Rings orbit={scene.orbit} />
            {scene.orbit.radius >= 130 && <ZoneNames orbit={scene.orbit} scale={scene.scale} />}
            {outcome !== "playing" && <JourneyPath planets={scene.planets} orbit={scene.orbit} />}
            {scene.planets.map((planet) => (
              <PlanetDot
                key={planet.id}
                planet={planet}
                highlighted={planet.id === scene.highlightId}
                scale={scene.scale}
              />
            ))}
            <CenterMarker
              orbit={scene.orbit}
              outcome={outcome}
              word={targetWord}
              size={scene.marker}
              scale={scene.scale}
            />
          </svg>
          {scene.planets.map((planet) =>
            planet.label ? (
              <PlanetLabel
                key={planet.id}
                planet={planet}
                placement={planet.label}
                highlighted={planet.id === scene.highlightId}
                scale={scene.scale}
              />
            ) : null
          )}
        </>
      )}
    </div>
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
      {RINGS.map((ring) => (
        <circle
          key={ring.fraction}
          cx={orbit.cx}
          cy={orbit.cy}
          r={ring.fraction * orbit.radius}
          className={ring.stroke}
          strokeOpacity={ring.opacity}
          strokeDasharray={ring.dash}
        />
      ))}
    </g>
  );
}

function ZoneNames({ orbit, scale }: { orbit: Orbit; scale: number }) {
  return (
    <g className="fill-muted" fontSize={12 * scale} fontWeight={500} textAnchor="middle">
      {ZONE_LABELS.map((zone) => (
        <text
          key={zone.band}
          x={orbit.cx}
          y={orbit.cy - zone.fraction * orbit.radius}
          dominantBaseline="central"
        >
          {zone.label}
        </text>
      ))}
    </g>
  );
}

/** Once the game is over: the route the guesses took, ending at the word. */
function JourneyPath({ planets, orbit }: { planets: Planet[]; orbit: Orbit }) {
  const points = [...planets.map((p) => `${p.x},${p.y}`), `${orbit.cx},${orbit.cy}`].join(" ");
  return (
    <motion.polyline
      points={points}
      fill="none"
      className="stroke-band-close"
      strokeOpacity={0.5}
      strokeWidth={1.5}
      strokeDasharray="3 5"
      strokeLinecap="round"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, delay: 0.3 }}
    />
  );
}

function PlanetDot({
  planet,
  highlighted,
  scale,
}: {
  planet: Planet;
  highlighted: boolean;
  scale: number;
}) {
  return (
    <g>
      {highlighted && (
        <circle
          cx={planet.x}
          cy={planet.y}
          r={planet.dotRadius + HALO * scale}
          fill="none"
          className={BAND_STROKE[planet.band]}
          strokeOpacity={0.7}
          strokeWidth={2}
        />
      )}
      <motion.circle
        cx={planet.x}
        cy={planet.y}
        r={planet.dotRadius}
        className={cx(BAND_FILL[planet.band], "stroke-paper")}
        strokeWidth={2.5}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
      />
    </g>
  );
}

function PlanetLabel({
  planet,
  placement,
  highlighted,
  scale,
}: {
  planet: Planet;
  placement: LabelPlacement;
  highlighted: boolean;
  scale: number;
}) {
  const height = LABEL.height * scale;
  // Hang the label from its anchor the same way the layout measured it.
  const origin = LABEL_ORIGIN[placement.side];
  const style: CSSProperties = {
    left: placement.x,
    top: placement.y,
    translate: `${-origin.x * 100}% ${-origin.y * 100}%`,
    height,
    paddingInline: LABEL.paddingX * scale,
    fontSize: LABEL.fontSize * scale,
    lineHeight: `${height - 4}px`,
  };
  return (
    <motion.span
      className={cx(
        "absolute rounded-full border-2 border-ink bg-paper whitespace-nowrap text-ink tabular-nums",
        // Gold is the word's colour; the latest guess stands out by being raised.
        highlighted ? "font-bold shadow-ledge-sm" : "font-semibold"
      )}
      style={style}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
    >
      {planet.text}
    </motion.span>
  );
}

interface MarkerSize {
  width: number;
  height: number;
}

/** The centre is a "؟" while playing, and the secret word once the game is over. */
function markerSize(outcome: Outcome, word: string | undefined, scale: number): MarkerSize {
  if (outcome === "playing" || !word) return { width: 44 * scale, height: 44 * scale };
  return { width: Math.max(88, 40 + word.length * 13) * scale, height: 44 * scale };
}

function CenterMarker({
  orbit,
  outcome,
  word,
  size,
  scale,
}: {
  orbit: Orbit;
  outcome: Outcome;
  word?: string;
  size: MarkerSize;
  scale: number;
}) {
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
      <AnimatePresence initial={false} mode="wait">
        <motion.g
          key={finished ? "word" : "question"}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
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
            fontSize={22 * scale}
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

function describeMap(guesses: Guess[], outcome: Outcome, targetWord?: string): string {
  const closest = guesses
    .filter((guess) => !guess.is_correct)
    .sort((a, b) => b.similarity_score - a.similarity_score)
    .slice(0, 5)
    .map(
      (g) => `${g.word} ${formatScore(g.similarity_score)} ${getBand(g.similarity_score).label}`
    );
  const centre = outcome === "playing" ? "" : `في المركز الكلمة السرية: ${targetWord}. `;
  const rest = closest.length ? `أقرب التخمينات: ${closest.join("، ")}` : "لا تخمينات بعد";
  return `خريطة المعنى. ${centre}${rest}`;
}
