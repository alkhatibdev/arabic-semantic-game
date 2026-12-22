import { TextButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBulb, IconChevronUp, IconFlag } from "@/components/ui/icons";
import { cx } from "@/lib/cx";
import type { WodHint } from "@/types/game";

interface MobileDrawerProps {
  hints: WodHint[];
  guessCount: number;
  onShowGuesses: () => void;
  onGiveUp: () => void;
  className?: string;
}

/**
 * The panel above the word field on phones: the latest hint, a way into the
 * full list of guesses, and the way out.
 */
export function MobileDrawer({
  hints,
  guessCount,
  onShowGuesses,
  onGiveUp,
  className,
}: MobileDrawerProps) {
  const latestHint = hints[hints.length - 1];

  return (
    <Card className={cx("flex flex-col pt-2 pb-0.5", className)}>
      <span aria-hidden="true" className="mb-1 h-1 w-9 self-center rounded-full bg-handle" />

      {latestHint && (
        <>
          <p className="flex min-h-10 items-center gap-2 px-4 py-1.5">
            <IconBulb width={16} height={16} className="shrink-0 text-band-close" />
            <span className="shrink-0 text-[13px] font-semibold text-muted">
              تلميح {latestHint.hint_order}
            </span>
            <span className="text-[15px] font-semibold">{latestHint.hint_text}</span>
          </p>
          <hr className="mx-4 border-surface-raised" />
        </>
      )}

      <div className="flex items-center justify-between ps-4 pe-3">
        <TextButton tone="paper" onClick={onShowGuesses} className="text-sm">
          كل التخمينات · {guessCount}
          <IconChevronUp width={16} height={16} />
        </TextButton>
        <TextButton onClick={onGiveUp} className="text-[13px]">
          <IconFlag width={14} height={14} />
          استسلام
        </TextButton>
      </div>
    </Card>
  );
}
