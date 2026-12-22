import { cx } from "@/lib/cx";
import type { WodHint } from "@/types/game";

/** The hints revealed so far, numbered in the order they were given. */
export function HintList({ hints, className }: { hints: WodHint[]; className?: string }) {
  if (hints.length === 0) return null;

  return (
    <ol className={cx("flex flex-col gap-2.5", className)}>
      {hints.map((hint) => (
        <li key={hint.hint_order} className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-[22px] shrink-0 items-center justify-center rounded-full border-2 border-ink bg-gold text-xs font-bold text-ink tabular-nums">
            {hint.hint_order}
          </span>
          <span className="text-[15px] leading-relaxed font-semibold">{hint.hint_text}</span>
        </li>
      ))}
    </ol>
  );
}
