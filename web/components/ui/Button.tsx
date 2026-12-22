import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";

/**
 * Buttons in the "raised" style: an ink outline over a lapis ledge, pressed
 * down into the ledge on tap. Links that should look like buttons use
 * raisedClass() directly.
 */

/**
 * gold: the main action on screen. paper: everything else on a sheet or card.
 * surface: quiet controls that sit on the sky, like the header's.
 */
type Tone = "gold" | "paper" | "surface";
/** sm is for the header; md and lg for everything else. */
type Size = "sm" | "md" | "lg";
type Shape = "label" | "icon";

const BASE =
  "inline-flex shrink-0 items-center justify-center border-ink font-bold transition-transform duration-75 active:shadow-none disabled:pointer-events-none disabled:border-disabled disabled:bg-transparent disabled:text-disabled disabled:shadow-none";

// Each tone sets its own text colour: cx() cannot settle two text-* classes.
const TONES: Record<Tone, string> = {
  gold: "bg-gold text-ink",
  paper: "bg-paper text-ink",
  surface: "bg-surface text-paper hover:bg-surface-raised",
};

// Small buttons look 36px but answer taps over 44px, the comfortable minimum.
const SMALL_TARGET = "relative after:absolute after:-inset-1";

// Border width, radius and ledge grow together, so they are set per size.
const SIZES: Record<Shape, Record<Size, string>> = {
  label: {
    sm: `h-9 gap-1.5 rounded-xl border-2 px-3 text-sm shadow-ledge-sm active:translate-y-[3px] ${SMALL_TARGET}`,
    md: "h-11 gap-2 rounded-[14px] border-[2.5px] px-4 text-[15px] shadow-ledge-sm active:translate-y-[3px]",
    lg: "h-14 gap-2 rounded-[18px] border-[3px] px-5 text-[17px] shadow-ledge active:translate-y-1",
  },
  icon: {
    sm: `size-9 rounded-full border-2 shadow-ledge-sm active:translate-y-[3px] ${SMALL_TARGET}`,
    md: "size-11 rounded-full border-[2.5px] shadow-ledge-sm active:translate-y-[3px]",
    lg: "size-14 rounded-[18px] border-[3px] shadow-ledge active:translate-y-1",
  },
};

export function raisedClass({
  tone = "paper",
  size = "md",
  shape = "label",
}: { tone?: Tone; size?: Size; shape?: Shape } = {}): string {
  return cx(BASE, TONES[tone], SIZES[shape][size]);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
  size?: Size;
}

export function Button({ tone, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cx(raisedClass({ tone, size }), className)} {...props} />;
}

interface IconButtonProps extends ButtonProps {
  /** Spoken name of the button, also shown as a tooltip. */
  label: string;
}

export function IconButton({
  label,
  tone,
  size,
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(raisedClass({ tone, size, shape: "icon" }), className)}
      {...props}
    />
  );
}

interface TextButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "muted" | "paper";
}

/** A quiet button with no outline, for secondary actions like "استسلام". */
export function TextButton({
  tone = "muted",
  className,
  type = "button",
  ...props
}: TextButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex min-h-11 items-center gap-1.5 rounded-lg transition-colors disabled:opacity-50",
        tone === "muted"
          ? "font-semibold text-muted hover:text-paper"
          : "font-bold text-paper hover:text-gold",
        className
      )}
      {...props}
    />
  );
}
