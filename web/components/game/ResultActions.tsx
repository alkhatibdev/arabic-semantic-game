"use client";

import Link from "next/link";
import { Button, raisedClass } from "@/components/ui/Button";
import { IconCalendar, IconShare } from "@/components/ui/icons";
import { useShare } from "@/hooks/useShare";
import { cx } from "@/lib/cx";
import { scoreOf, type GameView } from "@/lib/game";
import { challengeHref } from "@/lib/routes";
import { buildShareText } from "@/lib/share";
import { getTodayDate, shiftDateUTC } from "@/lib/utils";
import { copy } from "@/lib/copy";

interface ResultActionsProps {
  view: GameView;
  date: string;
  gameNumber: number;
  className?: string;
}

/**
 * Where the word field was, once the game is over: share a win, and move on to
 * the previous day's challenge. A game given up has nothing to share.
 */
export function ResultActions({ view, date, gameNumber, className }: ResultActionsProps) {
  const share = useShare();
  const previous = gameNumber > 1 ? challengeHref(shiftDateUTC(date, -1)) : null;

  function handleShare() {
    const text = buildShareText({
      gameNumber,
      today: date === getTodayDate(),
      attempts: view.attempts,
      hintsUsed: view.hintsUsed,
      scores: view.guesses.map(scoreOf),
    });
    share(text, new URL(challengeHref(date), window.location.origin).toString());
  }

  if (view.outcome === "gave_up") {
    return previous ? (
      <div className={className}>
        <Link href={previous} className={cx(raisedClass({ tone: "gold", size: "lg" }), "w-full")}>
          <IconCalendar width={20} height={20} />
          {copy.days.playPrevious}
        </Link>
      </div>
    ) : null;
  }

  return (
    <div className={cx("flex gap-2.5", className)}>
      <Button tone="gold" size="lg" className="flex-1" onClick={handleShare}>
        <IconShare width={20} height={20} />
        {copy.result.share}
      </Button>
      {previous && (
        <Link
          href={previous}
          aria-label={copy.days.previous}
          title={copy.days.previous}
          className={raisedClass({ size: "lg", shape: "icon" })}
        >
          <IconCalendar width={22} height={22} />
        </Link>
      )}
    </div>
  );
}
