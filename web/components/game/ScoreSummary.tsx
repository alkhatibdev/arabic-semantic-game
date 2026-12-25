"use client";

import { motion } from "framer-motion";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { RollingNumber } from "@/components/ui/RollingNumber";
import { cx } from "@/lib/cx";
import type { GameView } from "@/lib/game";
import { pop, rise } from "@/lib/motion";
import { formatScore, getBand } from "@/lib/proximity";
import { BandChip } from "./BandChip";
import { ProximityMeter } from "./ProximityMeter";
import { copy } from "@/lib/copy";

/**
 * The headline numbers: the best score so far (or the word, once the game is
 * over) and how many attempts it took, over a meter showing how near the best
 * guess has come. A new best counts up to its score, and its word and band
 * come in with it.
 */
export function ScoreSummary({ view, className }: { view: GameView; className?: string }) {
  const best = view.outcome === "won" ? 100 : view.closest?.similarity_score;

  return (
    <div className={cx("flex flex-col gap-2.5", className)}>
      <div className="flex items-end justify-between gap-4">
        <Headline view={view} />
        <div className="flex flex-col items-center gap-0.5 pb-1.5">
          <span className="text-xs font-medium text-muted">{copy.summary.guesses}</span>
          <RollingNumber
            value={view.attempts}
            className="text-[26px] leading-tight font-bold tabular-nums"
          />
        </div>
      </div>
      <ProximityMeter score={best} />
    </div>
  );
}

function Headline({ view }: { view: GameView }) {
  if (view.outcome === "won" && view.targetWord) {
    return <Stat label={copy.summary.won} score={100} word={view.targetWord} />;
  }

  if (view.outcome === "gave_up" && view.targetWord) {
    return (
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs font-medium text-muted">{copy.summary.secretWord}</span>
        <motion.span {...rise()} className="truncate text-[34px] leading-tight font-bold">
          {view.targetWord}
        </motion.span>
      </div>
    );
  }

  if (view.closest) {
    return (
      <Stat
        label={copy.summary.closest}
        score={view.closest.similarity_score}
        word={view.closest.word}
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted">{copy.summary.emptyTitle}</span>
      <span className="text-lg font-semibold">{copy.summary.emptyPrompt}</span>
    </div>
  );
}

function Stat({ label, score, word }: { label: string; score: number; word: string }) {
  const band = getBand(score);
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Gold is the word's colour, so only the word itself gets it. */}
        <AnimatedNumber
          value={score}
          from={0}
          format={formatScore}
          className={cx(
            "text-[44px] leading-[1.1] font-bold tabular-nums transition-colors duration-500",
            score >= 100 ? "text-gold" : "text-paper"
          )}
        />
        {/* Keyed, so a new best's word and band come in rather than swap in place. */}
        <motion.span key={word} {...rise()} className="truncate text-lg font-semibold">
          {word}
        </motion.span>
        <motion.span key={band.id} {...pop(0.15)} className="flex shrink-0">
          <BandChip band={band} />
        </motion.span>
      </div>
    </div>
  );
}
