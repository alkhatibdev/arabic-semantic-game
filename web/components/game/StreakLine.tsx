import { IconCalendar } from "@/components/ui/icons";
import { daysLabel } from "@/lib/arabic";
import { copy } from "@/lib/copy";

/** How many days in a row the player has found the word, on a row of the result card. */
export function StreakLine({ streak }: { streak: number }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-sm text-muted">
        <IconCalendar width={16} height={16} />
        {copy.result.streak}
      </span>
      <span className="text-lg font-bold tabular-nums">{daysLabel(streak)}</span>
    </div>
  );
}
