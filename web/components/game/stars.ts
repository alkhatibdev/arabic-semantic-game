/**
 * A fixed star field, tiled behind the map. It is generated from a seed, so it
 * is identical on every render and every visit.
 */

export const STAR_TILE = { width: 720, height: 900 };

export interface Star {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

/** Small seeded random number generator (mulberry32). */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

const random = seededRandom(23);

export const STARS: Star[] = Array.from({ length: 140 }, (_, i) => {
  const bright = i < 10;
  return {
    x: round(random() * STAR_TILE.width),
    y: round(random() * STAR_TILE.height),
    r: round(bright ? 1.5 + random() * 0.4 : 0.6 + random() * 0.8),
    opacity: round(bright ? 0.6 + random() * 0.25 : 0.2 + random() * 0.4),
  };
});
