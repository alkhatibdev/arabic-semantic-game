import { cx } from "@/lib/cx";
import type { GameView } from "@/lib/game";
import { formatScore, getBand } from "@/lib/proximity";
import { BandChip } from "./BandChip";
import { ProximityMeter } from "./ProximityMeter";

/**
 * The headline numbers: the best score so far (or the word, once the game is
 * over) and how many attempts it took, over a meter showing how near the best
 * guess has come.
 */
export function ScoreSummary({ view, className }: { view: GameView; className?: string }) {
  const best = view.outcome === "won" ? 100 : view.closest?.similarity_score;

  return (
    <div className={cx("flex flex-col gap-2.5", className)}>
      <div className="flex items-end justify-between gap-4">
        <Headline view={view} />
        <div className="flex flex-col items-center gap-0.5 pb-1.5">
          <span className="text-xs font-medium text-muted">التخمينات</span>
          <span className="text-[26px] leading-tight font-bold tabular-nums">{view.attempts}</span>
        </div>
      </div>
      <ProximityMeter score={best} />
    </div>
  );
}

function Headline({ view }: { view: GameView }) {
  if (view.outcome === "won" && view.targetWord) {
    return <Stat label="وصلت إلى المركز" score={100} word={view.targetWord} />;
  }

  if (view.outcome === "gave_up" && view.targetWord) {
    return (
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-xs font-medium text-muted">الكلمة السرية</span>
        <span className="truncate text-[34px] leading-tight font-bold">{view.targetWord}</span>
      </div>
    );
  }

  if (view.closest) {
    return (
      <Stat
        label="أقرب ما وصلت إليه"
        score={view.closest.similarity_score}
        word={view.closest.word}
      />
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted">لم تخمّن بعد</span>
      <span className="text-lg font-semibold">اكتب أي كلمة لتبدأ</span>
    </div>
  );
}

function Stat({ label, score, word }: { label: string; score: number; word: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs font-medium text-muted">{label}</span>
      <div className="flex min-w-0 items-center gap-2.5">
        {/* Gold is the word's colour, so only the word itself gets it. */}
        <span
          className={cx(
            "text-[44px] leading-[1.1] font-bold tabular-nums",
            score >= 100 ? "text-gold" : "text-paper"
          )}
        >
          {formatScore(score)}
        </span>
        <span className="truncate text-lg font-semibold">{word}</span>
        <BandChip band={getBand(score)} />
      </div>
    </div>
  );
}
