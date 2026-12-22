import type { BandId } from "@/lib/proximity";

/**
 * Tailwind classes for each proximity band. They are written out in full so
 * Tailwind can find them in the source; never build them with string
 * templates. The colours themselves are tokens in app/globals.css.
 */

export const BAND_FILL: Record<BandId, string> = {
  far: "fill-band-far",
  distant: "fill-band-distant",
  orbit: "fill-band-orbit",
  near: "fill-band-near",
  close: "fill-band-close",
  center: "fill-gold",
};

export const BAND_STROKE: Record<BandId, string> = {
  far: "stroke-band-far",
  distant: "stroke-band-distant",
  orbit: "stroke-band-orbit",
  near: "stroke-band-near",
  close: "stroke-band-close",
  center: "stroke-gold",
};

export const BAND_BORDER: Record<BandId, string> = {
  far: "border-band-far",
  distant: "border-band-distant",
  orbit: "border-band-orbit",
  near: "border-band-near",
  close: "border-band-close",
  center: "border-gold",
};

export const BAND_BG: Record<BandId, string> = {
  far: "bg-band-far",
  distant: "bg-band-distant",
  orbit: "bg-band-orbit",
  near: "bg-band-near",
  close: "bg-band-close",
  center: "bg-gold",
};

/**
 * Text colour on each band's fill, for the band chips. Every pair passes WCAG
 * 2 AA (4.5:1). Distant's mid blue is the close call: paper reads a little
 * crisper there but only reaches 3.7:1, while ink reaches 4.9:1.
 */
export const BAND_TEXT_ON: Record<BandId, string> = {
  far: "text-paper",
  distant: "text-ink",
  orbit: "text-ink",
  near: "text-ink",
  close: "text-ink",
  center: "text-ink",
};
