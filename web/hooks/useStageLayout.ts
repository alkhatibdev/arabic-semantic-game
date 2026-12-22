"use client";

import { RefObject, useEffect, useState } from "react";
import type { Rect } from "@/lib/orbit";

export interface StageLayout {
  /** Size of the whole screen area the map is drawn on. */
  width: number;
  height: number;
  /** The free part of it, between the controls, where the map is centred. */
  stage: Rect;
}

function sameLayout(a: StageLayout, b: StageLayout): boolean {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.stage.x === b.stage.x &&
    a.stage.y === b.stage.y &&
    a.stage.width === b.stage.width &&
    a.stage.height === b.stage.height
  );
}

/**
 * Measures `stage` relative to `container`, and keeps measuring as either
 * changes size. Null until the first measurement arrives.
 */
export function useStageLayout(
  container: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null>
): StageLayout | null {
  const [layout, setLayout] = useState<StageLayout | null>(null);

  useEffect(() => {
    const outer = container.current;
    const inner = stage.current;
    if (!outer || !inner) return;

    const measure = () => {
      const a = outer.getBoundingClientRect();
      const b = inner.getBoundingClientRect();
      const next: StageLayout = {
        width: a.width,
        height: a.height,
        stage: { x: b.left - a.left, y: b.top - a.top, width: b.width, height: b.height },
      };
      setLayout((current) => (current && sameLayout(current, next) ? current : next));
    };

    // A ResizeObserver reports each element's size as soon as it starts
    // observing, so the first measurement needs no separate call.
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [container, stage]);

  return layout;
}
