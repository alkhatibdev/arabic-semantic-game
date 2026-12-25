"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useMapGlide } from "@/hooks/useMapGlide";
import type { StageLayout } from "@/hooks/useStageLayout";
import { cx } from "@/lib/cx";
import type { Outcome } from "@/lib/game";
import { ENTRANCE, TWEEN, stagger } from "@/lib/motion";
import { DOT_RADIUS, fitOrbit, layoutPlanets, visibleZoneNames, type Point } from "@/lib/orbit";
import { formatScore, getBand } from "@/lib/proximity";
import type { Guess } from "@/types/game";
import { CenterMarker, markerSize } from "./CenterMarker";
import { JourneyPath } from "./JourneyPath";
import { OrbitPlanet } from "./OrbitPlanet";
import { PlanetFlight, type FlightTarget } from "./PlanetFlight";
import { PlanetLabel } from "./PlanetLabel";
import { Sky } from "./Sky";
import { copy } from "@/lib/copy";

/** At or above this width (px) the map is drawn larger, as on a desktop. */
const WIDE_SCREEN = 1024;

/** Seconds after the word appears before the win's wave and the route set off. */
const FINALE_DELAY = 0.2;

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
  /** Where the latest guess was sent from (the word field's button), in this map's coordinates. */
  launchPoint: Point | null;
  /** Put the map in the screen; it places its own layers behind and in front of the controls. */
  className?: string;
}

/**
 * The map behind the game: the secret word at the centre, each guess a planet
 * whose distance shows how close its meaning is. It fills the whole screen
 * behind the controls and centres itself in the free stage between them.
 *
 * When it opens, the rings spread out from the centre and the guesses made so
 * far fly in from beyond the edge, one after another. Each new guess then
 * flies out of the word field's button and falls into its orbit, over the
 * controls it leaves, and gets its label once it lands. The winning guess
 * flies into the centre, and the word appears when it arrives.
 */
export function OrbitMap({
  layout,
  guesses,
  latestId,
  outcome,
  targetWord,
  seed,
  launchPoint,
  className,
}: OrbitMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  // What was already there when the map opened: those guesses fly in one
  // after another, and a finished game's finale waits for them.
  const [openingIds] = useState(() => new Set(guesses.map((guess) => guess.id)));
  const [openedFinished] = useState(outcome !== "playing");

  // Planets whose flight is over. Labels wait for their planet to land.
  const [landed, setLanded] = useState<ReadonlySet<number>>(() => new Set());
  const markLanded = useCallback(
    (id: number) => setLanded((current) => (current.has(id) ? current : new Set(current).add(id))),
    []
  );

  const scene = useMemo(() => {
    if (!layout) return null;
    const scale = layout.width >= WIDE_SCREEN ? 1.17 : 1;
    const orbit = fitOrbit(layout.stage, 14 * scale, 360);
    const marker = markerSize(outcome, targetWord, scale, orbit.radius);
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
    const zoneNames = visibleZoneNames(planets, orbit, scale);
    return { scale, orbit, marker, planets, highlightId, zoneNames };
  }, [layout, guesses, latestId, outcome, targetWord, seed]);

  useMapGlide(mapRef, layout, scene?.orbit ?? null);

  // A win made during this visit waits for the winning guess to reach the
  // centre: until then the map still shows the game in play.
  const winning = outcome === "won" ? guesses.find((guess) => guess.is_correct) : undefined;
  const winFlying = winning && !openingIds.has(winning.id) && !landed.has(winning.id);
  const shownOutcome: Outcome = winFlying ? "playing" : outcome;

  const finaleDelay = openedFinished
    ? stagger(openingIds.size, ENTRANCE.planets) + TWEEN.flight.duration * 0.6
    : FINALE_DELAY;

  // Guesses flying from the word field: drawn over the controls, so they are
  // seen leaving the button. Each hands over to the map when it lands.
  const launched: FlightTarget[] = [];
  if (scene) {
    for (const planet of scene.planets) {
      if (!openingIds.has(planet.id) && !landed.has(planet.id)) launched.push(planet);
    }
    if (winFlying) {
      const { cx: x, cy: y } = scene.orbit;
      const dotRadius = DOT_RADIUS.center * scene.scale;
      launched.push({ id: winning.id, x, y, angle: 0, distance: 0, band: "center", dotRadius });
    }
  }

  return (
    <div
      role="img"
      aria-label={describeMap(guesses, outcome, targetWord)}
      className={cx("pointer-events-none", className)}
    >
      {layout && scene && (
        <>
          {/* The map itself, behind the controls. */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div
              ref={mapRef}
              className="absolute inset-0"
              style={{ transformOrigin: `${scene.orbit.cx}px ${scene.orbit.cy}px` }}
            >
              <svg width={layout.width} height={layout.height} className="absolute inset-0 block">
                <Sky orbit={scene.orbit} scale={scene.scale} zoneNames={scene.zoneNames} />
                {shownOutcome !== "playing" && (
                  <JourneyPath planets={scene.planets} orbit={scene.orbit} delay={finaleDelay} />
                )}
                {scene.planets.map((planet, index) =>
                  landed.has(planet.id) ? (
                    <OrbitPlanet
                      key={planet.id}
                      planet={planet}
                      scale={scene.scale}
                      highlighted={planet.id === scene.highlightId}
                    />
                  ) : openingIds.has(planet.id) ? (
                    <PlanetFlight
                      key={planet.id}
                      target={planet}
                      orbit={scene.orbit}
                      delay={stagger(index, ENTRANCE.planets)}
                      onLand={markLanded}
                    />
                  ) : null
                )}
                <CenterMarker
                  orbit={scene.orbit}
                  outcome={shownOutcome}
                  word={targetWord}
                  size={markerSize(shownOutcome, targetWord, scene.scale, scene.orbit.radius)}
                  scale={scene.scale}
                  waveDelay={finaleDelay}
                />
              </svg>
              <AnimatePresence>
                {scene.planets.map((planet) =>
                  planet.label && landed.has(planet.id) ? (
                    <PlanetLabel
                      // A new side is a new label: the old one fades out as this one grows in.
                      key={`${planet.id}-${planet.label.side}`}
                      planet={planet}
                      placement={planet.label}
                      highlighted={planet.id === scene.highlightId}
                      scale={scene.scale}
                    />
                  ) : null
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Guesses in flight from the word field, in front of the controls. */}
          <svg
            aria-hidden="true"
            width={layout.width}
            height={layout.height}
            className="absolute inset-0 z-10 block"
          >
            {launched.map((target) => (
              <PlanetFlight
                key={target.id}
                target={target}
                orbit={scene.orbit}
                from={launchPoint ?? undefined}
                onLand={markLanded}
              />
            ))}
          </svg>
        </>
      )}
    </div>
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
  const { map } = copy;
  const word = outcome !== "playing" && targetWord ? [map.word(targetWord)] : [];
  const rest = closest.length ? map.closest(closest.join("، ")) : map.empty;
  return [map.label, ...word, rest].join(" ");
}
