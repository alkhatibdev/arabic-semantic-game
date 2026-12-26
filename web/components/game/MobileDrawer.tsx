"use client";

import { motion } from "framer-motion";
import { TextButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBulb, IconChevronUp, IconFlag, IconSpinner } from "@/components/ui/icons";
import { hintsLeftLabel } from "@/lib/arabic";
import { cx } from "@/lib/cx";
import { rise } from "@/lib/motion";
import type { WodHint } from "@/types/game";
import { copy } from "@/lib/copy";

interface MobileDrawerProps {
  hints: WodHint[];
  maxHints: number;
  /** A hint is on its way. */
  requestingHint: boolean;
  guessCount: number;
  onShowHints: () => void;
  onShowGuesses: () => void;
  onGiveUp: () => void;
  className?: string;
}

/**
 * The panel above the word field on phones: the way into hints (showing the
 * latest one once there is one), the way into the full list of guesses, and
 * the way out. While a hint is on its way the row says so, in case the pop-up
 * is closed, and a new hint rises into the row as it arrives.
 */
export function MobileDrawer({
  hints,
  maxHints,
  requestingHint,
  guessCount,
  onShowHints,
  onShowGuesses,
  onGiveUp,
  className,
}: MobileDrawerProps) {
  const latestHint = hints[hints.length - 1];
  const hintsLeft = Math.max(0, maxHints - hints.length);

  return (
    <Card className={cx("flex flex-col pt-2 pb-0.5", className)}>
      <span aria-hidden="true" className="mb-1 h-1 w-9 self-center rounded-full bg-handle" />

      {(latestHint || hintsLeft > 0) && (
        <>
          <button
            type="button"
            onClick={onShowHints}
            aria-haspopup="dialog"
            className="mx-2 flex min-h-11 items-center gap-2 rounded-xl px-2 py-1.5 text-start transition-colors hover:bg-surface-raised"
          >
            {requestingHint ? (
              // One short line that keeps its size, so the map above does not
              // shift. The pop-up says more.
              <>
                <IconSpinner width={16} height={16} className="shrink-0 text-band-close" />
                <span className="flex-1 text-[15px] font-semibold">{copy.hints.loading}</span>
              </>
            ) : (
              <>
                <IconBulb width={16} height={16} className="shrink-0 text-band-close" />
                {latestHint ? (
                  <motion.span
                    key={latestHint.hint_order}
                    {...rise()}
                    className="flex flex-1 items-center gap-2"
                  >
                    <span className="shrink-0 text-[13px] font-semibold text-muted">
                      {copy.hints.latest(latestHint.hint_order, maxHints)}
                    </span>
                    <span className="flex-1 text-[15px] font-semibold">{latestHint.hint_text}</span>
                  </motion.span>
                ) : (
                  <>
                    <span className="flex-1 text-[15px] font-semibold">{copy.hints.request}</span>
                    <span className="shrink-0 text-[13px] font-semibold text-muted">
                      {hintsLeftLabel(hintsLeft)}
                    </span>
                  </>
                )}
              </>
            )}
            <IconChevronUp width={16} height={16} className="shrink-0 text-muted" />
          </button>
          <hr className="mx-4 border-surface-raised" />
        </>
      )}

      <div className="flex items-center justify-between ps-4 pe-3">
        <TextButton tone="paper" onClick={onShowGuesses} className="text-sm">
          {copy.guesses.showAll(guessCount)}
          <IconChevronUp width={16} height={16} />
        </TextButton>
        <TextButton onClick={onGiveUp} className="text-[13px]">
          <IconFlag width={14} height={14} />
          {copy.giveUp.button}
        </TextButton>
      </div>
    </Card>
  );
}
