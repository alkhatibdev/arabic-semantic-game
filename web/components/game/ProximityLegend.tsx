import { cx } from "@/lib/cx";
import { SCALE_SEGMENTS, SCALE_START } from "@/lib/proximity";
import { BAND_BG } from "./bandStyles";
import { copy } from "@/lib/copy";

// Five bands, then a narrower column for the sun.
const COLUMNS = "grid grid-cols-[repeat(5,minmax(0,1fr))_44px] gap-x-0.5";

/** The proximity scale with every band named, for the how-to-play guide. */
export function ProximityLegend({ className }: { className?: string }) {
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <div className={cx(COLUMNS, "items-center")} aria-hidden="true">
        {SCALE_SEGMENTS.map((segment) => (
          <span
            key={segment.band.id}
            className={cx("h-2.5 rounded-full", BAND_BG[segment.band.id])}
          />
        ))}
        <span className="size-5 justify-self-center rounded-full border-2 border-ink bg-gold shadow-ledge-sm" />
      </div>
      <ul className={cx(COLUMNS, "text-center")}>
        {SCALE_SEGMENTS.map((segment) => (
          <li key={segment.band.id} className="flex flex-col">
            <span className="text-[11px] font-bold">{segment.band.label}</span>
            <span className="text-[10px] text-muted tabular-nums">
              {segment.from === SCALE_START ? copy.meter.below(segment.to) : `${segment.from}+`}
            </span>
          </li>
        ))}
        <li className="flex flex-col">
          <span className="text-[11px] font-bold">{copy.bands.center}</span>
          <span className="text-[10px] text-muted tabular-nums">100</span>
        </li>
      </ul>
    </div>
  );
}
