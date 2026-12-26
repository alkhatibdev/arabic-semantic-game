"use client";

import { motion } from "framer-motion";
import { TextButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconFlag } from "@/components/ui/icons";
import { cx } from "@/lib/cx";
import type { GameView } from "@/lib/game";
import { ENTRANCE, resultDelay, rise, stagger } from "@/lib/motion";
import type { WodHint } from "@/types/game";
import { GuessList } from "./GuessList";
import { HintsCard } from "./HintsCard";
import { ResultCard } from "./ResultCard";
import { ScoreSummary } from "./ScoreSummary";
import { copy } from "@/lib/copy";

interface SidePanelProps {
  view: GameView;
  date: string;
  /** The player's win streak, once known; see ResultCard. */
  streak: number | null;
  hints: WodHint[];
  hintRequestedAt: number | null;
  hintError: string | null;
  onRequestHint: () => void;
  justFinished: boolean;
  onGiveUp: () => void;
  className?: string;
}

/**
 * Wide screens: everything a phone keeps in the drawer and in sheets, beside
 * the map. Its cards rise in one after another when the game opens.
 */
export function SidePanel({
  view,
  date,
  streak,
  hints,
  hintRequestedAt,
  hintError,
  onRequestHint,
  justFinished,
  onGiveUp,
  className,
}: SidePanelProps) {
  const playing = view.outcome === "playing";

  return (
    <aside aria-label={copy.common.details} className={cx("flex-col gap-4", className)}>
      <Card {...rise(stagger(0, ENTRANCE.panels))} className="px-5 py-4">
        <ScoreSummary view={view} />
      </Card>

      {playing ? (
        <motion.div key="hints" {...rise(stagger(1, ENTRANCE.panels))}>
          <HintsCard
            hints={hints}
            maxHints={view.maxHints}
            requestedAt={hintRequestedAt}
            error={hintError}
            onRequest={onRequestHint}
          />
        </motion.div>
      ) : (
        <motion.div
          key="result"
          {...rise(resultDelay(view.outcome, justFinished, stagger(1, ENTRANCE.panels)))}
        >
          <ResultCard view={view} date={date} streak={streak} justFinished={justFinished} />
        </motion.div>
      )}

      <Card
        {...rise(stagger(2, ENTRANCE.panels))}
        className="flex min-h-0 flex-1 flex-col px-3 pt-4 pb-3"
      >
        <GuessList
          guesses={view.guesses}
          latestId={playing ? view.latest?.id : undefined}
          title={copy.guesses.title(view.attempts)}
        />
      </Card>

      {playing && (
        <motion.div {...rise(stagger(3, ENTRANCE.panels))} className="self-end">
          <TextButton onClick={onGiveUp} className="text-sm">
            <IconFlag width={16} height={16} />
            {copy.giveUp.button}
          </TextButton>
        </motion.div>
      )}
    </aside>
  );
}
