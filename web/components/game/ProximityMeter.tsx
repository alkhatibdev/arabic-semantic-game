"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { useTween } from "@/hooks/useTween";
import { cx } from "@/lib/cx";
import { pop } from "@/lib/motion";
import {
  SCALE_SEGMENTS,
  formatScore,
  getBand,
  scalePosition,
  segmentFill,
  type BandId,
  type ScaleSegment,
} from "@/lib/proximity";
import { BAND_BG, BAND_BORDER } from "./bandStyles";
import { copy } from "@/lib/copy";

interface ProximityMeterProps {
  /** The score to show. With none, the meter shows the empty scale. */
  score?: number;
  /** "md" shows the whole scale and the sun, with both ends named; "sm" is a bar for a list row. */
  size?: "sm" | "md";
  className?: string;
}

/**
 * How close a score is to the word, along the proximity scale.
 *
 * "md" draws the whole scale, cold blues to warm orange and gold, as outlined
 * cells that fill in up to the score, with a marker there and the sun (the word
 * itself) at the end. Captions name the two ends, so the meter can be read
 * without the guide. "sm" is a plain bar in the colour of the score's band.
 *
 * Both fill up from the far end when they appear, and run on to a new score
 * when it changes, so the eye can follow how much nearer a guess came.
 *
 * The page is right to left, so the scale starts on the right and the word
 * waits on the left.
 */
export function ProximityMeter({ score, size = "md", className }: ProximityMeterProps) {
  const band = score === undefined ? undefined : getBand(score);
  const found = score !== undefined && score >= 100;
  const md = size === "md";
  const shown = useTween(score ?? 0, { from: 0 });

  // In a list row the score and band are already read out, so the small meter
  // is only a picture there.
  const a11y = md
    ? {
        role: "meter",
        "aria-label": copy.meter.label,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": score ?? 0,
        "aria-valuetext": band ? `${formatScore(score!)}، ${band.label}` : copy.meter.empty,
      }
    : { "aria-hidden": true };

  const cells = (
    <div className={cx("relative flex flex-1", md ? "gap-0.5" : "gap-px")}>
      {SCALE_SEGMENTS.map((segment) => (
        <span
          key={segment.band.id}
          className={cx(
            "relative flex-1 overflow-hidden rounded-full",
            md ? cx("h-2 border-[1.5px]", BAND_BORDER[segment.band.id]) : "h-1.5 bg-paper/12"
          )}
        >
          <SegmentFill
            segment={segment}
            score={shown}
            band={md || !band ? segment.band.id : band.id}
          />
        </span>
      ))}

      {md && band && !found && <Marker score={shown} band={band.id} />}
    </div>
  );

  if (!md) {
    return (
      <div {...a11y} className={cx("flex items-center", className)}>
        {cells}
      </div>
    );
  }

  return (
    <div {...a11y} className={cx("flex flex-col gap-1", className)}>
      <div className="flex items-center gap-1.5">
        {cells}
        <motion.span
          // A new key when the word is found, so the sun pops as it lights up.
          key={found ? "found" : "waiting"}
          aria-hidden="true"
          className={cx(
            "size-4 shrink-0 rounded-full border-2",
            found ? "border-ink bg-gold shadow-ledge-sm" : "border-gold"
          )}
          {...(found ? pop(0.5) : {})}
        />
      </div>
      <div aria-hidden="true" className="flex justify-between text-[11px] font-medium text-muted">
        <span>{SCALE_SEGMENTS[0].band.label}</span>
        <span>{copy.bands.center}</span>
      </div>
    </div>
  );
}

/** One cell's fill, following the score as it moves. */
function SegmentFill({
  segment,
  score,
  band,
}: {
  segment: ScaleSegment;
  score: MotionValue<number>;
  band: BandId;
}) {
  const width = useTransform(score, (s) => `${segmentFill(segment, s) * 100}%`);
  return (
    <motion.span className={cx("absolute inset-y-0 start-0", BAND_BG[band])} style={{ width }} />
  );
}

/** The dot that rides along the scale at the score. */
function Marker({ score, band }: { score: MotionValue<number>; band: BandId }) {
  const right = useTransform(score, (s) => `${scalePosition(s) * 100}%`);
  return (
    <motion.span
      aria-hidden="true"
      className={cx(
        "absolute top-1/2 size-3.5 translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper",
        BAND_BG[band]
      )}
      style={{ right }}
    />
  );
}
