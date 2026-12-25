/**
 * Geometry of the orbit map.
 *
 * The secret word sits at the centre. A guess's distance from it comes from
 * its score: the closer the meaning, the smaller its orbit. The angle carries
 * no meaning. Guesses are spread around the circle with the golden angle, in
 * the order they were made, so a new guess never moves an old one.
 *
 * Everything here is arithmetic in CSS pixels, so components/game/orbit/
 * only has to draw the result.
 */
import { BANDS, SCALE_START, formatScore, getBand, scalePosition, type BandId } from "./proximity";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Orbit {
  cx: number;
  cy: number;
  /** Radius of the outer ring, where a guess scoring EDGE_SCORE or less sits. */
  radius: number;
}

/** A guess scoring this or lower sits on the outer ring: the far end of the scale. */
export const EDGE_SCORE = SCALE_START;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Distance from the centre, as a fraction of the outer ring: 0 at the centre, 1 at the edge. */
export function orbitFraction(score: number): number {
  return 1 - scalePosition(score);
}

/** Angle, in radians, of the guess made at `index` (0 for the first guess). */
export function orbitAngle(index: number, seed: number): number {
  return seed + index * GOLDEN_ANGLE;
}

/** A stable rotation per challenge date, so each day's map is laid out differently. */
export function seedFromDate(date: string): number {
  let hash = 7;
  for (let i = 0; i < date.length; i++) hash = (hash * 31 + date.charCodeAt(i)) % 3600;
  return (hash / 3600) * 2 * Math.PI;
}

/** One ring at each boundary between bands, from the centre outwards. */
export const BAND_RINGS: { band: BandId; fraction: number }[] = BANDS.filter(
  (band) => band.min > EDGE_SCORE && band.min < 100
)
  .map((band) => ({ band: band.id, fraction: orbitFraction(band.min) }))
  .sort((a, b) => a.fraction - b.fraction);

/**
 * Where each band's name is written: midway across its ring. The two
 * innermost bands are left unnamed, because the centre marker covers them.
 */
export const ZONE_LABELS: { band: BandId; label: string; fraction: number }[] = BANDS.slice(2).map(
  (band, i) => ({
    band: band.id,
    label: band.label,
    fraction: (orbitFraction(BANDS[i + 1].min) + orbitFraction(band.min)) / 2,
  })
);

/** Zone names are only written when the outer ring has at least this radius (px). */
export const ZONE_NAMES_MIN_RADIUS = 130;

/** Zone name size at scale 1. The width is estimated from the text, generously. */
export const ZONE_NAME = { fontSize: 12, height: 16, charWidth: 6.2 };

/** A zone's name, written on the vertical through the centre, midway across its band. */
export interface ZoneName {
  band: BandId;
  label: string;
  /** The box the name covers; it is written at the box's centre. */
  box: Rect;
}

/**
 * The zone names to write: those no guess's dot sits on, since a guess means
 * more than the name of its ring. None when the map is too small for them.
 */
export function visibleZoneNames(planets: readonly Dot[], orbit: Orbit, scale: number): ZoneName[] {
  if (orbit.radius < ZONE_NAMES_MIN_RADIUS) return [];
  const height = ZONE_NAME.height * scale;
  return ZONE_LABELS.map((zone) => {
    const width = zone.label.length * ZONE_NAME.charWidth * scale;
    const box = {
      x: orbit.cx - width / 2,
      y: orbit.cy - zone.fraction * orbit.radius - height / 2,
      width,
      height,
    };
    return { band: zone.band, label: zone.label, box };
  }).filter((name) => !planets.some((planet) => circleTouches(planet, name.box)));
}

/** Centres the map in the stage, keeping `padding` clear around the outer ring. */
export function fitOrbit(stage: Rect, padding: number, maxRadius = Infinity): Orbit {
  return {
    cx: stage.x + stage.width / 2,
    cy: stage.y + stage.height / 2,
    radius: Math.max(0, Math.min(maxRadius, Math.min(stage.width, stage.height) / 2 - padding)),
  };
}

export interface PlanetInput {
  id: number;
  word: string;
  score: number;
}

/**
 * Which way a label extends from its planet. The corner sides sit above or
 * below the planet and run left or right from it, with the planet under the
 * label's rounded end: they are the fallback when no plain side has room.
 */
export type LabelSide =
  | "right"
  | "left"
  | "above"
  | "below"
  | "above-left"
  | "above-right"
  | "below-left"
  | "below-right";

/** Where a planet's name goes: the label hangs from (x, y) on its `side`. */
export interface LabelPlacement {
  side: LabelSide;
  x: number;
  y: number;
}

/**
 * The point of a label that sits on its anchor, per side, as fractions of the
 * label's width and height: { x: 1, y: 0.5 } is the middle of its right edge.
 * The layout measures labels with it and OrbitMap draws them with it.
 */
export const LABEL_ORIGIN: Record<LabelSide, { x: number; y: number }> = {
  right: { x: 0, y: 0.5 },
  left: { x: 1, y: 0.5 },
  above: { x: 0.5, y: 1 },
  below: { x: 0.5, y: 0 },
  "above-left": { x: 1, y: 1 },
  "above-right": { x: 0, y: 1 },
  "below-left": { x: 1, y: 0 },
  "below-right": { x: 0, y: 0 },
};

/** The box a label of this size covers when it hangs from `placement`. */
export function labelBox(placement: LabelPlacement, width: number, height: number): Rect {
  const origin = LABEL_ORIGIN[placement.side];
  return {
    x: placement.x - origin.x * width,
    y: placement.y - origin.y * height,
    width,
    height,
  };
}

export interface Planet extends PlanetInput {
  band: BandId;
  x: number;
  y: number;
  /** The same position seen from the centre: direction in radians, and distance in px. */
  angle: number;
  distance: number;
  dotRadius: number;
  /** "قراءة · 71.8": the word and its score, as the label shows them. */
  text: string;
  /**
   * Null when there was no free space for a label, or a more important
   * guess's label covers this one's dot; the planet then shows as a dot.
   */
  label: LabelPlacement | null;
}

export interface LayoutOptions {
  /** Rotation for this challenge; see seedFromDate. */
  seed: number;
  /** Labels must stay inside this area (the free part of the screen). */
  bounds: Rect;
  /** 1 on phones; larger on wide screens. Multiplies dots and labels. */
  scale: number;
  /** Most labels to draw. Planets beyond this show as dots only. */
  maxLabels: number;
  /** This planet is labelled first and drawn with a halo: the latest guess. */
  highlightId?: number;
  /** Half the width and height of the marker at the centre, kept free of labels. */
  centerClearance: { x: number; y: number };
}

/** Dot size per band at scale 1: nearer guesses are drawn larger. */
export const DOT_RADIUS: Record<BandId, number> = {
  far: 6,
  distant: 6.5,
  orbit: 7.5,
  near: 8.5,
  close: 9.5,
  center: 10,
};

/** Label size at scale 1. The width is estimated from the text, generously. */
export const LABEL = { height: 24, paddingX: 10, charWidth: 6.2, gap: 6, fontSize: 12 };

/** Extra space the latest guess's halo takes around its dot, at scale 1. */
export const HALO = 6;

/**
 * On a crowded map, the first this many labels (the latest guess, then the
 * nearest) may cover less important guesses' dots rather than be left out.
 */
export const PRIORITY_LABELS = 3;

export function layoutPlanets(
  guesses: PlanetInput[],
  orbit: Orbit,
  options: LayoutOptions
): Planet[] {
  const planets: Planet[] = guesses.map((guess, index) => {
    const band = getBand(guess.score).id;
    const angle = orbitAngle(index, options.seed);
    const distance = orbitFraction(guess.score) * orbit.radius;
    return {
      ...guess,
      band,
      x: orbit.cx + distance * Math.cos(angle),
      y: orbit.cy + distance * Math.sin(angle),
      angle,
      distance,
      dotRadius: DOT_RADIUS[band] * options.scale,
      text: `${guess.word} · ${formatScore(guess.score)}`,
      label: null,
    };
  });

  placeLabels(planets, orbit, options);
  return planets;
}

/**
 * Guesses already made when the map opens were not sent from anywhere on
 * screen: they start just beyond the outer ring (this many outer-ring radii
 * from the centre), this far round the centre (radians) from where they land.
 */
export const FLIGHT_START = 1.3;
export const FLIGHT_SWEEP = 0.6;

/**
 * Where a guess is drawn `progress` of the way through its flight, as an
 * offset from where it lands: zero at progress 1.
 *
 * A new guess starts at `from`, the button it was sent with. It falls into
 * orbit: its distance from the centre closes steadily, so it never cuts
 * across the word, while its angle round the centre (the short way round)
 * starts slowly and catches up. So it rises out of the button towards the
 * word first, then swings round and arrives along its orbit. A flight to the
 * centre itself (distance 0) heads straight in.
 */
export function flightOffset(
  planet: Pick<Planet, "x" | "y" | "angle" | "distance">,
  orbit: Orbit,
  progress: number,
  from?: Point
): Point {
  const start = from
    ? {
        angle: Math.atan2(from.y - orbit.cy, from.x - orbit.cx),
        distance: Math.hypot(from.x - orbit.cx, from.y - orbit.cy),
      }
    : { angle: planet.angle - FLIGHT_SWEEP, distance: orbit.radius * FLIGHT_START };
  const turn = planet.distance > 0 ? shortestTurn(start.angle, planet.angle) : 0;

  const distance = start.distance + (planet.distance - start.distance) * progress;
  const angle = start.angle + turn * progress * progress;
  return {
    x: orbit.cx + distance * Math.cos(angle) - planet.x,
    y: orbit.cy + distance * Math.sin(angle) - planet.y,
  };
}

/** The signed turn, in radians, from one angle to another the short way round: -π to π. */
function shortestTurn(from: number, to: number): number {
  const turn = (to - from) % (2 * Math.PI);
  if (turn > Math.PI) return turn - 2 * Math.PI;
  if (turn < -Math.PI) return turn + 2 * Math.PI;
  return turn;
}

/**
 * The guesses that came closer than every guess before them, in the order
 * they were made: the route the player took towards the word.
 */
export function bestSoFar<T extends { score: number }>(planets: T[]): T[] {
  let best = -Infinity;
  return planets.filter((planet) => {
    if (planet.score <= best) return false;
    best = planet.score;
    return true;
  });
}

/**
 * Gives labels to as many planets as fit, the latest guess first and then the
 * nearest, each on the first side where it neither leaves `bounds` nor covers
 * another label, a dot, the centre marker or a zone name.
 *
 * When there is no such side, the first PRIORITY_LABELS planets take the side
 * that covers the fewest dots, as long as none of them is another of the first
 * PRIORITY_LABELS; the guesses it covers get no label. Mutates the planets it
 * was handed (they are new).
 */
function placeLabels(planets: Planet[], orbit: Orbit, options: LayoutOptions) {
  const { scale, bounds, highlightId, maxLabels } = options;
  const height = LABEL.height * scale;
  const center: Rect = {
    x: orbit.cx - options.centerClearance.x,
    y: orbit.cy - options.centerClearance.y,
    width: options.centerClearance.x * 2,
    height: options.centerClearance.y * 2,
  };
  const names = visibleZoneNames(planets, orbit, scale);
  const taken: Rect[] = [center, ...names.map((name) => name.box)];

  const queue = [...planets].sort(
    (a, b) => Number(b.id === highlightId) - Number(a.id === highlightId) || b.score - a.score
  );
  const rank = new Map(queue.map((planet, i) => [planet.id, i]));
  const covered = new Set<number>();

  queue.slice(0, maxLabels).forEach((planet, i) => {
    if (covered.has(planet.id)) return;
    const width = (LABEL.paddingX * 2 + planet.text.length * LABEL.charWidth) * scale;
    const reach = planet.dotRadius + (LABEL.gap + (planet.id === highlightId ? HALO : 0)) * scale;

    let best: { placement: LabelPlacement; box: Rect; under: Planet[] } | null = null;
    for (const candidate of candidates(planet, width, height, reach, orbit.cx)) {
      if (!contains(bounds, candidate.box)) continue;
      if (taken.some((other) => overlaps(other, candidate.box, 4 * scale))) continue;

      const under = planets.filter(
        (other) => other !== planet && circleTouches(other, candidate.box)
      );
      if (under.length === 0) {
        best = { ...candidate, under };
        break;
      }
      const mayCover =
        i < PRIORITY_LABELS && under.every((other) => (rank.get(other.id) ?? 0) >= PRIORITY_LABELS);
      if (mayCover && (!best || under.length < best.under.length)) best = { ...candidate, under };
    }

    if (best) {
      planet.label = best.placement;
      taken.push(best.box);
      for (const other of best.under) covered.add(other.id);
    }
  });
}

/**
 * The places a label can go, in order of preference: beside the planet (the
 * side facing away from the centre first), centred above or below it, then
 * the corners, those running away from the centre first.
 */
function candidates(planet: Planet, width: number, height: number, reach: number, cx: number) {
  const { x, y } = planet;
  // A corner label's rounded end sits right over (or under) the planet.
  const end = height / 2;
  const anchors: Record<LabelSide, { x: number; y: number }> = {
    right: { x: x + reach, y },
    left: { x: x - reach, y },
    above: { x, y: y - reach },
    below: { x, y: y + reach },
    "above-left": { x: x + end, y: y - reach },
    "above-right": { x: x - end, y: y - reach },
    "below-left": { x: x + end, y: y + reach },
    "below-right": { x: x - end, y: y + reach },
  };
  const order: LabelSide[] =
    x >= cx
      ? [
          "right",
          "left",
          "above",
          "below",
          "above-right",
          "below-right",
          "above-left",
          "below-left",
        ]
      : [
          "left",
          "right",
          "above",
          "below",
          "above-left",
          "below-left",
          "above-right",
          "below-right",
        ];

  return order.map((side) => {
    const placement = { side, ...anchors[side] };
    return { placement, box: labelBox(placement, width, height) };
  });
}

function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

function overlaps(a: Rect, b: Rect, margin = 0): boolean {
  return (
    a.x < b.x + b.width + margin &&
    b.x < a.x + a.width + margin &&
    a.y < b.y + b.height + margin &&
    b.y < a.y + a.height + margin
  );
}

/** Where a guess's dot is, and how big. */
type Dot = Pick<Planet, "x" | "y" | "dotRadius">;

function circleTouches(planet: Dot, box: Rect): boolean {
  const nearestX = Math.max(box.x, Math.min(planet.x, box.x + box.width));
  const nearestY = Math.max(box.y, Math.min(planet.y, box.y + box.height));
  return Math.hypot(planet.x - nearestX, planet.y - nearestY) < planet.dotRadius + 2;
}
