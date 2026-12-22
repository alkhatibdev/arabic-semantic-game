import { TextButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconFlag } from "@/components/ui/icons";
import { cx } from "@/lib/cx";
import type { GameView } from "@/lib/game";
import type { WodHint } from "@/types/game";
import { GuessList } from "./GuessList";
import { HintsCard } from "./HintsCard";
import { ResultCard } from "./ResultCard";
import { ScoreSummary } from "./ScoreSummary";

interface SidePanelProps {
  view: GameView;
  date: string;
  hints: WodHint[];
  requestingHint: boolean;
  hintError: string | null;
  onRequestHint: () => void;
  justFinished: boolean;
  onGiveUp: () => void;
  className?: string;
}

/** Wide screens: everything a phone keeps in the drawer and in sheets, beside the map. */
export function SidePanel({
  view,
  date,
  hints,
  requestingHint,
  hintError,
  onRequestHint,
  justFinished,
  onGiveUp,
  className,
}: SidePanelProps) {
  const playing = view.outcome === "playing";

  return (
    <aside aria-label="تفاصيل التحدي" className={cx("flex-col gap-4", className)}>
      <Card className="px-5 py-4">
        <ScoreSummary view={view} />
      </Card>

      {playing ? (
        <HintsCard
          hints={hints}
          maxHints={view.maxHints}
          requesting={requestingHint}
          error={hintError}
          onRequest={onRequestHint}
        />
      ) : (
        <ResultCard view={view} date={date} justFinished={justFinished} />
      )}

      <Card className="flex min-h-0 flex-1 flex-col px-3 pt-4 pb-3">
        <GuessList
          guesses={view.guesses}
          latestId={playing ? view.latest?.id : undefined}
          title={`التخمينات · ${view.attempts}`}
        />
      </Card>

      {playing && (
        <TextButton onClick={onGiveUp} className="self-end text-sm">
          <IconFlag width={16} height={16} />
          استسلام
        </TextButton>
      )}
    </aside>
  );
}
