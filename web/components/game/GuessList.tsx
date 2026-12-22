"use client";

import { useMemo, useState } from "react";
import { cx } from "@/lib/cx";
import { sortGuesses, type GuessOrder } from "@/lib/game";
import type { Guess } from "@/types/game";
import { GuessRow } from "./GuessRow";

const ORDERS: { id: GuessOrder; label: string }[] = [
  { id: "closest", label: "الأقرب" },
  { id: "latest", label: "الأحدث" },
];

interface GuessListProps {
  /** Oldest first, as GameView gives them. */
  guesses: Guess[];
  latestId?: number;
  /** Heading beside the sort switch; leave out where the container already has one. */
  title?: string;
  className?: string;
}

/** Every guess so far, sorted by closeness or by time. */
export function GuessList({ guesses, latestId, title, className }: GuessListProps) {
  const [order, setOrder] = useState<GuessOrder>("closest");
  const sorted = useMemo(() => sortGuesses(guesses, order), [guesses, order]);
  const attemptNumber = useMemo(
    () => new Map(guesses.map((guess, index) => [guess.id, index + 1])),
    [guesses]
  );

  return (
    <div className={cx("flex min-h-0 flex-col gap-3", className)}>
      <div className="flex items-center justify-between gap-3 px-2">
        {title && <h2 className="text-base font-bold">{title}</h2>}
        <div
          role="group"
          aria-label="ترتيب التخمينات"
          className="ms-auto flex rounded-xl border-2 border-ink bg-sky p-0.5"
        >
          {ORDERS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={order === option.id}
              onClick={() => setOrder(option.id)}
              className={cx(
                "h-9 rounded-[10px] px-3 text-[13px] font-bold transition-colors",
                order === option.id ? "bg-paper text-ink" : "text-muted hover:text-paper"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="px-2 py-6 text-center text-sm text-muted">
          تظهر تخميناتك هنا، مرتّبة من الأقرب إلى الأبعد.
        </p>
      ) : (
        <ol className="-mx-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto px-1">
          {sorted.map((guess, index) => (
            <GuessRow
              key={guess.id}
              guess={guess}
              number={order === "closest" ? index + 1 : (attemptNumber.get(guess.id) ?? index + 1)}
              isLatest={guess.id === latestId}
            />
          ))}
        </ol>
      )}
    </div>
  );
}
