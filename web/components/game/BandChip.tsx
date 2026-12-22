import type { Band } from "@/lib/proximity";
import { cx } from "@/lib/cx";
import { BAND_BG, BAND_TEXT_ON } from "./bandStyles";

/** A band's name in its colour: "قريب", "في المدار"... */
export function BandChip({ band, className }: { band: Band; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-6 shrink-0 items-center rounded-full border-2 border-ink px-2.5 text-xs font-bold",
        BAND_BG[band.id],
        BAND_TEXT_ON[band.id],
        className
      )}
    >
      {band.label}
    </span>
  );
}
