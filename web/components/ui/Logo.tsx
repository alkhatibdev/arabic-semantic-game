import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cx } from "@/lib/cx";
import { copy } from "@/lib/copy";

interface LogoMarkProps {
  size?: number;
  /** Sets the guess circling the word, for waiting. Still for players who ask for less motion. */
  orbiting?: boolean;
  className?: string;
}

/**
 * The mark: a word (the gold core) with its orbit and one guess circling it.
 * app/icon.svg and app/opengraph-image.png are drawn from the same shapes.
 */
export function LogoMark({ size = 30, orbiting = false, className }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={cx("shrink-0", className)}
    >
      <circle
        cx="32"
        cy="32"
        r="25"
        fill="none"
        className="stroke-paper"
        strokeOpacity="0.5"
        strokeWidth="4"
      />
      <circle cx="32" cy="32" r="11" className="fill-gold stroke-ink" strokeWidth="4" />
      {/* Rotates about the centre of the viewBox, where the word sits. */}
      <g className={cx("origin-center", orbiting && "motion-safe:animate-orbit")}>
        <circle cx="49.7" cy="14.3" r="7.5" className="fill-paper stroke-ink" strokeWidth="4" />
      </g>
    </svg>
  );
}

/** Mark and name, linking to today's challenge. */
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={copy.header.logo}
      className="flex items-center gap-2 rounded-xl lg:gap-2.5"
    >
      <LogoMark className="lg:size-9" />
      <span className="text-2xl font-bold lg:text-[28px]">{SITE_NAME}</span>
    </Link>
  );
}
