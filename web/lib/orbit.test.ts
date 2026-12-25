import { describe, expect, it } from "vitest";
import {
  BAND_RINGS,
  EDGE_SCORE,
  LABEL,
  FLIGHT_START,
  ZONE_LABELS,
  PRIORITY_LABELS,
  ZONE_NAMES_MIN_RADIUS,
  bestSoFar,
  fitOrbit,
  flightOffset,
  labelBox,
  layoutPlanets,
  orbitFraction,
  seedFromDate,
  visibleZoneNames,
  type LayoutOptions,
  type Planet,
  type Rect,
} from "./orbit";

describe("orbitFraction", () => {
  it("puts the word at the centre and unrelated words on the edge", () => {
    expect(orbitFraction(100)).toBe(0);
    expect(orbitFraction(EDGE_SCORE)).toBe(1);
    expect(orbitFraction(62.5)).toBe(0.5);
  });

  it("keeps out-of-range scores on the map", () => {
    expect(orbitFraction(3)).toBe(1);
    expect(orbitFraction(120)).toBe(0);
  });
});

describe("rings and zone names", () => {
  it("draws a ring at each band boundary, evenly spaced", () => {
    expect(BAND_RINGS.map((ring) => ring.band)).toEqual(["close", "near", "orbit", "distant"]);
    [0.2, 0.4, 0.6, 0.8].forEach((fraction, i) => {
      expect(BAND_RINGS[i].fraction).toBeCloseTo(fraction, 10);
    });
  });

  it("writes each outer band's name midway across it", () => {
    expect(ZONE_LABELS.map((zone) => zone.band)).toEqual(["near", "orbit", "distant", "far"]);
    [0.3, 0.5, 0.7, 0.9].forEach((fraction, i) => {
      expect(ZONE_LABELS[i].fraction).toBeCloseTo(fraction, 10);
    });
  });
});

describe("seedFromDate", () => {
  it("is stable for a date and differs between dates", () => {
    expect(seedFromDate("2026-12-22")).toBe(seedFromDate("2026-12-22"));
    expect(seedFromDate("2026-12-22")).not.toBe(seedFromDate("2026-12-23"));
  });

  it("is an angle", () => {
    const seed = seedFromDate("2026-12-22");
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThan(2 * Math.PI);
  });
});

describe("fitOrbit", () => {
  it("centres the map in the stage, padded on its shorter side", () => {
    expect(fitOrbit({ x: 0, y: 140, width: 390, height: 480 }, 14)).toEqual({
      cx: 195,
      cy: 380,
      radius: 181,
    });
  });

  it("stops growing at the maximum radius", () => {
    expect(fitOrbit({ x: 0, y: 0, width: 2000, height: 2000 }, 10, 360).radius).toBe(360);
  });

  it("never has a negative radius", () => {
    expect(fitOrbit({ x: 0, y: 0, width: 10, height: 10 }, 14).radius).toBe(0);
  });
});

describe("layoutPlanets", () => {
  const stage: Rect = { x: 0, y: 140, width: 390, height: 480 };
  const orbit = fitOrbit(stage, 14);
  const options: LayoutOptions = {
    seed: seedFromDate("2026-12-22"),
    bounds: stage,
    scale: 1,
    maxLabels: 6,
    centerClearance: { x: 28, y: 28 },
  };
  const guesses = [
    { id: 1, word: "سيارة", score: 37.5 },
    { id: 2, word: "قلم", score: 61 },
    { id: 3, word: "مجلة", score: 60.5 },
    { id: 4, word: "مكتبة", score: 70.6 },
    { id: 5, word: "قراءة", score: 71.8 },
    { id: 6, word: "ورقة", score: 52.3 },
    { id: 7, word: "شجرة", score: 31 },
    { id: 8, word: "مدرسة", score: 58.4 },
  ];

  it("places each guess at the distance its score gives", () => {
    for (const planet of layoutPlanets(guesses, orbit, options)) {
      const distance = Math.hypot(planet.x - orbit.cx, planet.y - orbit.cy);
      expect(distance).toBeCloseTo(orbitFraction(planet.score) * orbit.radius, 6);
    }
  });

  it("never moves earlier guesses when a new one arrives", () => {
    const before = layoutPlanets(guesses.slice(0, 5), orbit, options);
    const after = layoutPlanets(guesses, orbit, options);
    before.forEach((planet, i) => {
      expect(after[i].x).toBe(planet.x);
      expect(after[i].y).toBe(planet.y);
    });
  });

  it("labels nearest guesses first, up to the limit", () => {
    const planets = layoutPlanets(guesses, orbit, { ...options, maxLabels: 3 });
    const labelled = planets.filter((planet) => planet.label).map((planet) => planet.word);
    expect(labelled.length).toBeLessThanOrEqual(3);
    expect(labelled).toContain("قراءة");
  });

  it("labels the highlighted guess even when it is far", () => {
    const planets = layoutPlanets(guesses, orbit, { ...options, maxLabels: 1, highlightId: 7 });
    expect(planets.find((planet) => planet.id === 7)?.label).not.toBeNull();
  });

  it("falls back to a corner over the planet when no plain side has room", () => {
    // A map too small for zone names, so only the bounds decide the side.
    const orbit = { ...fitOrbit(stage, 14), radius: ZONE_NAMES_MIN_RADIUS - 1 };
    const [free] = layoutPlanets(guesses.slice(0, 1), orbit, options);
    const width = labelWidth(free);
    const reach = free.dotRadius + LABEL.gap;
    // One pixel too narrow for a label beside the planet, or centred over it.
    const bounds: Rect = {
      x: free.x - reach - width + 1,
      y: free.y - 100,
      width: reach + width * 1.5 - 2,
      height: 200,
    };
    const [planet] = layoutPlanets(guesses.slice(0, 1), orbit, { ...options, bounds });

    expect(planet.label?.side).toBe("above-left");
    const box = boxOf(planet);
    expect(box.x).toBeGreaterThanOrEqual(bounds.x);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
  });

  it("keeps labels inside the stage and clear of each other and the centre", () => {
    const planets = layoutPlanets(guesses, orbit, options);
    const boxes = planets.filter((planet) => planet.label).map(boxOf);
    const centre: Rect = { x: orbit.cx - 28, y: orbit.cy - 28, width: 56, height: 56 };

    for (const box of boxes) {
      expect(box.x).toBeGreaterThanOrEqual(stage.x);
      expect(box.y).toBeGreaterThanOrEqual(stage.y);
      expect(box.x + box.width).toBeLessThanOrEqual(stage.x + stage.width);
      expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height);
      expect(overlaps(box, centre)).toBe(false);
    }
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
  });

  it("keeps labels off the zone names", () => {
    // Enough guesses, at every distance, that some land beside the names.
    const many = Array.from({ length: 20 }, (_, i) => ({
      id: i + 1,
      word: "كلمة",
      score: 30 + ((i * 37) % 55),
    }));
    const planets = layoutPlanets(many, orbit, { ...options, maxLabels: 20 });
    const names = visibleZoneNames(planets, orbit, 1);
    expect(names.length).toBeGreaterThan(0);

    for (const box of planets.filter((planet) => planet.label).map(boxOf)) {
      for (const name of names) expect(overlaps(box, name.box)).toBe(false);
    }
  });

  describe("on a crowded phone map", () => {
    // A finished 28-guess game: no label fits without covering some dot.
    const scores = [
      60.9, 45.6, 41.2, 38.7, 47.9, 52.4, 40.3, 49.8, 55.2, 58.6, 54.1, 61.7, 57.4, 59.3, 60.2,
      56.8, 57.9, 86.7, 68.5, 68.4, 57.1, 74.6, 73.2, 72.1, 70.9, 63.4, 66.2, 69.8,
    ];
    const crowded = scores.map((score, i) => ({ id: i + 1, word: "كلمة", score }));
    const phone: Rect = { x: 0, y: 205, width: 390, height: 330 };
    const phoneOrbit = fitOrbit(phone, 14);
    const layout = (highlightId?: number) =>
      layoutPlanets(crowded, phoneOrbit, {
        ...options,
        seed: seedFromDate("2026-12-25"),
        bounds: phone,
        highlightId,
        centerClearance: { x: 60, y: 30 },
      });

    it("still labels the nearest guesses", () => {
      const labelled = layout().filter((planet) => planet.label);
      const nearest = [...crowded].sort((a, b) => b.score - a.score).slice(0, PRIORITY_LABELS);
      expect(labelled.map((planet) => planet.id)).toEqual(
        expect.arrayContaining(nearest.map((guess) => guess.id))
      );
    });

    it("still labels the latest guess while playing", () => {
      expect(layout(6).find((planet) => planet.id === 6)?.label).not.toBeNull();
    });

    it("never covers a labelled guess, nor lets labels overlap", () => {
      const planets = layout(6);
      const labelled = planets.filter((planet) => planet.label);
      const boxes = labelled.map(boxOf);
      boxes.forEach((a, i) =>
        boxes.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false))
      );
      for (const [i, box] of boxes.entries()) {
        for (const other of labelled) {
          if (other === labelled[i]) continue;
          expect(touches(other, box)).toBe(false);
        }
      }
    });
  });
});

describe("visibleZoneNames", () => {
  const orbit = { cx: 200, cy: 300, radius: 150 };

  it("centres each name on the vertical through the centre, at its zone's radius", () => {
    const names = visibleZoneNames([], orbit, 1);
    expect(names.map((name) => name.band)).toEqual(ZONE_LABELS.map((zone) => zone.band));
    names.forEach(({ box }, i) => {
      expect(box.x + box.width / 2).toBeCloseTo(orbit.cx, 6);
      expect(box.y + box.height / 2).toBeCloseTo(orbit.cy - ZONE_LABELS[i].fraction * 150, 6);
    });
  });

  it("leaves out a name a guess's dot sits on", () => {
    const [first] = visibleZoneNames([], orbit, 1);
    const dot = { x: orbit.cx, y: first.box.y + first.box.height / 2, dotRadius: 8 };
    const names = visibleZoneNames([dot], orbit, 1);
    expect(names.map((name) => name.band)).not.toContain(first.band);
    expect(names).toHaveLength(ZONE_LABELS.length - 1);
  });

  it("is empty when the map is too small for names", () => {
    expect(visibleZoneNames([], { cx: 0, cy: 0, radius: ZONE_NAMES_MIN_RADIUS - 1 }, 1)).toEqual(
      []
    );
  });
});

describe("bestSoFar", () => {
  it("keeps each guess that beat every guess before it, in order", () => {
    const scores = [37, 61, 45, 61, 70, 52, 86, 80].map((score) => ({ score }));
    expect(bestSoFar(scores).map((step) => step.score)).toEqual([37, 61, 70, 86]);
  });

  it("is empty without guesses", () => {
    expect(bestSoFar([])).toEqual([]);
  });
});

describe("flightOffset", () => {
  const orbit = { cx: 200, cy: 300, radius: 150 };
  const [planet] = layoutPlanets([{ id: 1, word: "قراءة", score: 71.8 }], orbit, {
    seed: 4,
    bounds: { x: 0, y: 0, width: 400, height: 600 },
    scale: 1,
    maxLabels: 0,
    centerClearance: { x: 28, y: 28 },
  });
  // The word field's button, below the map.
  const button = { x: 120, y: 560 };
  const along = (progress: number, from?: { x: number; y: number }, target = planet) => {
    const offset = flightOffset(target, orbit, progress, from);
    return { x: target.x + offset.x, y: target.y + offset.y };
  };
  const fromCentre = (point: { x: number; y: number }) =>
    Math.hypot(point.x - orbit.cx, point.y - orbit.cy);
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);

  it("sets off from the button the guess was sent with and lands on the planet", () => {
    const start = along(0, button);
    expect(start.x).toBeCloseTo(button.x, 6);
    expect(start.y).toBeCloseTo(button.y, 6);
    const landing = flightOffset(planet, orbit, 1, button);
    expect(landing.x).toBeCloseTo(0, 6);
    expect(landing.y).toBeCloseTo(0, 6);
  });

  it("rises out of the button towards the word before it swings round", () => {
    const early = along(0.05, button);
    const heading = Math.atan2(early.y - button.y, early.x - button.x);
    const towardsWord = Math.atan2(orbit.cy - button.y, orbit.cx - button.x);
    expect(Math.cos(heading - towardsWord)).toBeGreaterThan(0.95);
  });

  it("curves round the word rather than cutting across it", () => {
    const nearest = Math.min(...steps.map((progress) => fromCentre(along(progress, button))));
    expect(nearest).toBeCloseTo(planet.distance, 6);
  });

  it("without a button, comes in from beyond the outer ring", () => {
    expect(fromCentre(along(0))).toBeCloseTo(orbit.radius * FLIGHT_START, 6);
    const distances = steps.map((progress) => fromCentre(along(progress)));
    expect(distances).toEqual([...distances].sort((a, b) => b - a));
  });

  it("heads straight in to the centre", () => {
    const centre = { x: orbit.cx, y: orbit.cy, angle: 0, distance: 0 };
    const start = along(0, button, { ...planet, ...centre });
    const middle = along(0.5, button, { ...planet, ...centre });
    expect(middle.x).toBeCloseTo((start.x + orbit.cx) / 2, 6);
    expect(middle.y).toBeCloseTo((start.y + orbit.cy) / 2, 6);
    const end = along(1, button, { ...planet, ...centre });
    expect(end.x).toBeCloseTo(orbit.cx, 6);
    expect(end.y).toBeCloseTo(orbit.cy, 6);
  });
});

describe("labelBox", () => {
  it("hangs a label from its anchor on the given side", () => {
    const size = [80, 24] as const;
    expect(labelBox({ side: "right", x: 100, y: 50 }, ...size)).toEqual(box(100, 38));
    expect(labelBox({ side: "left", x: 100, y: 50 }, ...size)).toEqual(box(20, 38));
    expect(labelBox({ side: "above", x: 100, y: 50 }, ...size)).toEqual(box(60, 26));
    expect(labelBox({ side: "below", x: 100, y: 50 }, ...size)).toEqual(box(60, 50));
    expect(labelBox({ side: "above-left", x: 100, y: 50 }, ...size)).toEqual(box(20, 26));
    expect(labelBox({ side: "below-right", x: 100, y: 50 }, ...size)).toEqual(box(100, 50));

    function box(x: number, y: number): Rect {
      return { x, y, width: size[0], height: size[1] };
    }
  });
});

/** A label's width at scale 1, as the layout estimates it. */
function labelWidth(planet: Planet): number {
  return LABEL.paddingX * 2 + planet.text.length * LABEL.charWidth;
}

/** The box a planet's label covers at scale 1. */
function boxOf(planet: Planet): Rect {
  return labelBox(planet.label!, labelWidth(planet), LABEL.height);
}

/** Whether a planet's dot reaches into a box. */
function touches(planet: Planet, box: Rect): boolean {
  const nearestX = Math.max(box.x, Math.min(planet.x, box.x + box.width));
  const nearestY = Math.max(box.y, Math.min(planet.y, box.y + box.height));
  return Math.hypot(planet.x - nearestX, planet.y - nearestY) < planet.dotRadius;
}

function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
