import { cx } from "@/lib/cx";
import { scoreOf } from "@/lib/game";
import { formatScore, getBand } from "@/lib/proximity";
import type { Guess } from "@/types/game";
import { BAND_BG } from "./bandStyles";
import { ProximityMeter } from "./ProximityMeter";

interface GuessRowProps {
  guess: Guess;
  /** Rank by score, or the attempt number, depending on how the list is sorted. */
  number: number;
  isLatest: boolean;
}

/** One guess: its number, its band's colour, the word, and how near it came. */
export function GuessRow({ guess, number, isLatest }: GuessRowProps) {
  const score = scoreOf(guess);
  const band = getBand(score);

  return (
    <li
      className={cx(
        "flex h-[52px] items-center gap-3 rounded-xl px-3",
        isLatest && "bg-surface-raised"
      )}
    >
      <span className="w-5 shrink-0 text-xs font-semibold text-muted tabular-nums">{number}</span>
      <span
        aria-hidden="true"
        className={cx("size-3 shrink-0 rounded-full border-2 border-paper", BAND_BG[band.id])}
      />
      <span className="min-w-0 truncate text-base font-bold">{guess.word}</span>
      {isLatest && (
        <span className="shrink-0 rounded-full border-[1.5px] border-paper px-1.5 text-[11px] leading-4 font-semibold">
          الأحدث
        </span>
      )}
      <span className="sr-only">، {band.label}</span>
      <ProximityMeter score={score} size="sm" className="ms-auto w-20 shrink-0" />
      <span className="w-10 shrink-0 text-end text-base font-bold tabular-nums">
        {formatScore(score)}
      </span>
    </li>
  );
}
