"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { sortGuesses, type GuessOrder } from "@/lib/game";
import type { Guess } from "@/types/game";
import { GuessRow } from "./GuessRow";
import { copy } from "@/lib/copy";

const ORDERS: { id: GuessOrder; label: string }[] = [
  { id: "closest", label: copy.guesses.closest },
  { id: "latest", label: copy.guesses.latest },
];

interface GuessListProps {
  /** Oldest first, as GameView gives them. */
  guesses: Guess[];
  latestId?: number;
  /** Heading beside the sort switch; leave out where the container already has one. */
  title?: string;
  className?: string;
}

/**
 * Every guess so far, sorted by closeness or by time. A new guess slides into
 * its place and the rows below it make room; switching the order slides the
 * switch's pill across and moves each row to its new place.
 */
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
          aria-label={copy.guesses.order}
          className="relative ms-auto grid grid-cols-2 rounded-xl border-2 border-ink bg-sky p-0.5"
        >
          {/* The pill behind the chosen option: one column wide, sliding to the second. */}
          <span
            aria-hidden="true"
            className={cx(
              "absolute inset-y-0.5 start-0.5 w-[calc(50%-2px)] rounded-[10px] bg-paper transition-transform duration-300 ease-out motion-reduce:transition-none",
              order === ORDERS[1].id && "ltr:translate-x-full rtl:-translate-x-full"
            )}
          />
          {ORDERS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={order === option.id}
              onClick={() => setOrder(option.id)}
              className={cx(
                "relative h-9 rounded-[10px] px-3 text-[13px] font-bold transition-colors duration-300",
                order === option.id ? "text-ink" : "text-muted hover:text-paper"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="px-2 py-6 text-center text-sm text-muted">{copy.guesses.empty}</p>
      ) : (
        <motion.ol
          layoutScroll
          className="-mx-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto px-1"
        >
          {/* Rows already there when the list opens just appear; new ones slide in. */}
          <AnimatePresence initial={false}>
            {sorted.map((guess, index) => (
              <GuessRow
                key={guess.id}
                guess={guess}
                number={
                  order === "closest" ? index + 1 : (attemptNumber.get(guess.id) ?? index + 1)
                }
                isLatest={guess.id === latestId}
              />
            ))}
          </AnimatePresence>
        </motion.ol>
      )}
    </div>
  );
}
