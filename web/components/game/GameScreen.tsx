"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { GiveUpModal } from "@/components/modals/GiveUpModal";
import { GuessesModal } from "@/components/modals/GuessesModal";
import { HelpModal } from "@/components/modals/HelpModal";
import { HintModal } from "@/components/modals/HintModal";
import type { GameController } from "@/hooks/useGame";
import { useStageLayout } from "@/hooks/useStageLayout";
import { attemptsLabel } from "@/lib/arabic";
import { describeGame, type GameView } from "@/lib/game";
import { seedFromDate } from "@/lib/orbit";
import { formatScore, getBand } from "@/lib/proximity";
import { hasSeenHelp, markHelpSeen } from "@/lib/session";
import type { GameState } from "@/types/game";
import { GuessForm } from "./GuessForm";
import { HintButton } from "./HintButton";
import { MobileDrawer } from "./MobileDrawer";
import { OrbitMap } from "./OrbitMap";
import { ResultActions } from "./ResultActions";
import { ResultCard } from "./ResultCard";
import { ScoreSummary } from "./ScoreSummary";
import { SidePanel } from "./SidePanel";
import { TopBar } from "./TopBar";

type Dialog = "help" | "hints" | "guesses" | "give-up";

interface GameScreenProps {
  date: string;
  state: GameState;
  game: GameController;
}

/**
 * The game, laid out for the screen it is on.
 *
 * The map fills the whole screen behind everything else and centres itself on
 * the "stage": the free space the controls leave. Phones stack the controls
 * above and below the stage, and keep hints and the list of guesses in sheets.
 * Wide screens (lg and up) put all of that in a side panel instead.
 */
export function GameScreen({ date, state, game }: GameScreenProps) {
  const view = useMemo(() => describeGame(state), [state]);
  const seed = useMemo(() => seedFromDate(date), [date]);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const layout = useStageLayout(rootRef, stageRef);

  // This screen only renders in the browser, once the game has loaded, so
  // reading localStorage here is safe.
  const [dialog, setDialog] = useState<Dialog | null>(() => (hasSeenHelp() ? null : "help"));
  const closeDialog = () => setDialog(null);

  const playing = view.outcome === "playing";
  const remainingHints = Math.max(0, view.maxHints - view.hintsUsed);

  return (
    <div ref={rootRef} className="relative isolate flex h-dvh flex-col overflow-hidden">
      <OrbitMap
        className="absolute inset-0 -z-10"
        layout={layout}
        guesses={view.guesses}
        latestId={view.latest?.id}
        outcome={view.outcome}
        targetWord={view.targetWord}
        seed={seed}
      />

      <TopBar date={date} gameNumber={state.game_number} onShowHelp={() => setDialog("help")} />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse lg:gap-8 lg:px-8 lg:pb-6">
        <main className="flex min-h-0 flex-1 flex-col">
          <ScoreSummary view={view} className="px-5 pt-1 lg:hidden" />

          {/* Left empty: the map behind it is centred here. */}
          <div ref={stageRef} className="min-h-0 flex-1" />

          <div className="mx-auto flex w-full max-w-xl flex-col gap-3.5 px-3 pb-[max(18px,env(safe-area-inset-bottom))] lg:max-w-[560px] lg:px-0 lg:pb-0">
            {playing ? (
              <>
                <MobileDrawer
                  className="lg:hidden"
                  hints={state.hints}
                  guessCount={view.attempts}
                  onShowGuesses={() => setDialog("guesses")}
                  onGiveUp={() => setDialog("give-up")}
                />
                <div className="flex items-center gap-2.5 px-1 lg:px-0">
                  <GuessForm
                    className="flex-1"
                    submitting={game.submitting}
                    error={game.guessError}
                    onSubmit={game.submitGuess}
                    onEdit={game.clearGuessError}
                  />
                  <HintButton
                    className="lg:hidden"
                    remaining={remainingHints}
                    onClick={() => setDialog("hints")}
                  />
                </div>
              </>
            ) : (
              <>
                <ResultCard
                  className="lg:hidden"
                  view={view}
                  date={date}
                  justFinished={game.justFinished}
                  onShowGuesses={() => setDialog("guesses")}
                />
                <ResultActions
                  className="px-1 lg:px-0"
                  view={view}
                  date={date}
                  gameNumber={state.game_number}
                />
              </>
            )}
          </div>
        </main>

        <SidePanel
          className="hidden w-[400px] shrink-0 lg:flex"
          view={view}
          date={date}
          hints={state.hints}
          requestingHint={game.requestingHint}
          hintError={game.hintError}
          onRequestHint={game.requestHint}
          justFinished={game.justFinished}
          onGiveUp={() => setDialog("give-up")}
        />
      </div>

      {/* The map is a picture; this tells screen readers what each guess did. */}
      <p role="status" className="sr-only">
        {announce(view)}
      </p>

      <AnimatePresence>
        {dialog === "help" && (
          <HelpModal
            key="help"
            onClose={() => {
              markHelpSeen();
              closeDialog();
            }}
          />
        )}
        {dialog === "hints" && (
          <HintModal
            key="hints"
            hints={state.hints}
            maxHints={view.maxHints}
            requesting={game.requestingHint}
            error={game.hintError}
            onRequest={game.requestHint}
            onClose={closeDialog}
          />
        )}
        {dialog === "guesses" && (
          <GuessesModal
            key="guesses"
            guesses={view.guesses}
            latestId={playing ? view.latest?.id : undefined}
            onClose={closeDialog}
          />
        )}
        {dialog === "give-up" && (
          <GiveUpModal key="give-up" onConfirm={game.giveUp} onClose={closeDialog} />
        )}
      </AnimatePresence>
    </div>
  );
}

function announce(view: GameView): string {
  if (view.outcome === "won") {
    return `أحسنت! الكلمة هي ${view.targetWord}، وجدتها في ${attemptsLabel(view.attempts)}.`;
  }
  if (view.outcome === "gave_up") return `الكلمة السرية: ${view.targetWord}.`;
  if (!view.latest) return "";

  const score = view.latest.similarity_score;
  return `${view.latest.word}: ${formatScore(score)}، ${getBand(score).label}.`;
}
