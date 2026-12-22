import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { cx } from "@/lib/cx";

/**
 * The mark: a word (the gold core) with its orbit and one guess circling it.
 * app/icon.svg and app/opengraph-image.png are drawn from the same shapes.
 */
export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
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
      <circle cx="49.7" cy="14.3" r="7.5" className="fill-paper stroke-ink" strokeWidth="4" />
    </svg>
  );
}

/** Mark and name, linking to today's challenge. */
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${SITE_NAME}، تحدي اليوم`}
      className="flex items-center gap-2 rounded-xl lg:gap-2.5"
    >
      <LogoMark className="lg:size-9" />
      <span className="text-2xl font-bold lg:text-[28px]">{SITE_NAME}</span>
    </Link>
  );
}
