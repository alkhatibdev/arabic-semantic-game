"use client";

import Link from "next/link";
import { raisedClass } from "@/components/ui/Button";
import { IconChevronLeft, IconClock } from "@/components/ui/icons";
import { useNow } from "@/hooks/useNow";
import { cx } from "@/lib/cx";
import { formatCountdown, getTodayDate, msUntilNextChallenge } from "@/lib/utils";
import { copy } from "@/lib/copy";

/**
 * When the next word arrives. On an earlier day's challenge, or once midnight
 * passes, a button to today's instead: there it is the next thing to do, so it
 * must not read as a line of text. Paper, not gold, which is sharing's.
 */
export function NextChallenge({ date }: { date: string }) {
  const now = useNow();

  if (getTodayDate(now) > date) {
    return (
      <Link href="/" className={cx(raisedClass(), "my-3 w-full")}>
        {copy.days.playToday}
        <IconChevronLeft width={18} height={18} />
      </Link>
    );
  }

  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-sm text-muted">
        <IconClock width={16} height={16} />
        {copy.days.nextIn}
      </span>
      <span dir="ltr" className="text-lg font-bold tabular-nums">
        {formatCountdown(msUntilNextChallenge(now))}
      </span>
    </div>
  );
}
