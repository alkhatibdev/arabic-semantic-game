"use client";

import Link from "next/link";
import { IconChevronLeft, IconClock } from "@/components/ui/icons";
import { useNow } from "@/hooks/useNow";
import { formatCountdown, getTodayDateUTC, msUntilNextChallenge } from "@/lib/utils";

/**
 * When the next word arrives. On an earlier day's challenge, or once midnight
 * passes, it links to today's instead.
 */
export function NextChallenge({ date }: { date: string }) {
  const now = useNow();

  if (getTodayDateUTC(now) > date) {
    return (
      <Link
        href="/"
        className="flex min-h-11 items-center justify-between gap-3 rounded-lg font-bold hover:text-gold"
      >
        العب تحدي اليوم
        <IconChevronLeft width={18} height={18} />
      </Link>
    );
  }

  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-sm text-muted">
        <IconClock width={16} height={16} />
        التحدي القادم بعد
      </span>
      <span dir="ltr" className="text-lg font-bold tabular-nums">
        {formatCountdown(msUntilNextChallenge(now))}
      </span>
    </div>
  );
}
