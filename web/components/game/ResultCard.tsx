"use client";

import { useEffect, useRef } from "react";
import { TextButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconChevronUp } from "@/components/ui/icons";
import { attemptsLabel, hintsUsedLabel } from "@/lib/arabic";
import { cx } from "@/lib/cx";
import type { GameView } from "@/lib/game";
import { formatScore } from "@/lib/proximity";
import { NextChallenge } from "./NextChallenge";
import { StreakLine } from "./StreakLine";
import { copy } from "@/lib/copy";

interface ResultCardProps {
  view: GameView;
  date: string;
  /** Days in a row the player has won, shown once known; only today's win has one. */
  streak?: number | null;
  /** The game ended during this visit: move focus here, where the word field was. */
  justFinished: boolean;
  /** Phones only: the guesses live in a sheet, so the card links to it. */
  onShowGuesses?: () => void;
  className?: string;
}

/** How the game ended, and what comes next. */
export function ResultCard({
  view,
  date,
  streak,
  justFinished,
  onShowGuesses,
  className,
}: ResultCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (justFinished) headingRef.current?.focus({ preventScroll: true });
  }, [justFinished]);

  const { title, detail } = describeResult(view);

  return (
    <Card className={cx("flex flex-col px-[18px] pt-4 pb-1", className)}>
      <h2 ref={headingRef} tabIndex={-1} className="text-xl font-bold outline-none">
        {title}
      </h2>
      <p className="mt-1 mb-3 text-[13px] text-muted">{detail}</p>
      {streak != null && streak > 0 && (
        <>
          <hr className="border-surface-raised" />
          <StreakLine streak={streak} />
        </>
      )}
      <hr className="border-surface-raised" />
      <NextChallenge date={date} />
      {onShowGuesses && (
        <>
          <hr className="border-surface-raised" />
          <TextButton tone="paper" onClick={onShowGuesses} className="text-sm">
            {copy.guesses.showAll(view.attempts)}
            <IconChevronUp width={16} height={16} />
          </TextButton>
        </>
      )}
    </Card>
  );
}

function describeResult(view: GameView): { title: string; detail: string } {
  const closest = view.closest
    ? `${view.closest.word} ${formatScore(view.closest.similarity_score)}`
    : null;

  if (view.outcome === "won") {
    return {
      title:
        view.attempts === 1
          ? copy.result.firstTry
          : copy.result.foundIn(attemptsLabel(view.attempts)),
      detail: [hintsUsedLabel(view.hintsUsed), closest && copy.result.closestBefore(closest)]
        .filter(Boolean)
        .join(". "),
    };
  }

  return {
    title: copy.result.wordWas(view.targetWord ?? ""),
    detail:
      view.attempts === 0
        ? copy.result.gaveUpAtOnce
        : copy.result.gaveUpAfter(attemptsLabel(view.attempts), closest ?? ""),
  };
}
