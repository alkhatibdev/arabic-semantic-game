import type { ReactNode } from "react";
import Link from "next/link";
import { IconChevronLeft, IconChevronRight } from "@/components/ui/icons";
import { cx } from "@/lib/cx";
import { challengeHref } from "@/lib/routes";
import { formatChallengeDate, getTodayDate, shiftDateUTC } from "@/lib/utils";
import { copy } from "@/lib/copy";

interface DateNavProps {
  date: string;
  gameNumber: number;
}

/**
 * Steps between daily challenges: one slim pill, "#12 · 22 ديسمبر" between
 * the previous and next arrows. There is nothing before game #1 and nothing
 * after today.
 */
export function DateNav({ date, gameNumber }: DateNavProps) {
  const previous = gameNumber > 1 ? shiftDateUTC(date, -1) : null;
  const next = date < getTodayDate() ? shiftDateUTC(date, 1) : null;

  return (
    <nav
      aria-label={copy.days.nav}
      className="flex h-8 items-center rounded-full border-2 border-ink bg-surface shadow-ledge-sm"
    >
      <StepLink date={previous} label={copy.days.previous}>
        <IconChevronRight width={16} height={16} />
      </StepLink>
      <span className="px-1 text-[13px] font-semibold whitespace-nowrap tabular-nums">
        <span className="hidden text-muted min-[400px]:inline">#{gameNumber} · </span>
        {formatChallengeDate(date)}
      </span>
      <StepLink date={next} label={copy.days.next}>
        <IconChevronLeft width={16} height={16} />
      </StepLink>
    </nav>
  );
}

// The arrows fill the pill's height; their tap area reaches past it to 40px.
const STEP =
  "relative inline-flex size-7 shrink-0 items-center justify-center rounded-full after:absolute after:-inset-1.5";

function StepLink({
  date,
  label,
  children,
}: {
  date: string | null;
  label: string;
  children: ReactNode;
}) {
  if (!date) {
    return (
      <button type="button" disabled aria-label={label} className={cx(STEP, "text-disabled")}>
        {children}
      </button>
    );
  }
  return (
    <Link
      href={challengeHref(date)}
      aria-label={label}
      title={label}
      className={cx(STEP, "text-paper hover:bg-surface-raised")}
    >
      {children}
    </Link>
  );
}
