"use client";

import { useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GiveUpModal } from "@/components/modals/GiveUpModal";
import { GuessesModal } from "@/components/modals/GuessesModal";
import { HelpModal } from "@/components/modals/HelpModal";
import { HintModal } from "@/components/modals/HintModal";
import type { GameController } from "@/hooks/useGame";
import { useStageLayout } from "@/hooks/useStageLayout";
import { useStreak } from "@/hooks/useStreak";
import { attemptsLabel } from "@/lib/arabic";
import { describeGame, type GameView } from "@/lib/game";
import { ENTRANCE, resultDelay, rise } from "@/lib/motion";
import { seedFromDate, type Point } from "@/lib/orbit";
import { formatScore, getBand } from "@/lib/proximity";
import { hasSeenHelp, markHelpSeen } from "@/lib/session";
import { getTodayDate } from "@/lib/utils";
import type { GameState } from "@/types/game";
import { GuessError } from "./GuessError";
import { GuessForm } from "./GuessForm";
import { MobileDrawer } from "./MobileDrawer";
import { OrbitMap } from "./orbit/OrbitMap";
import { ResultActions } from "./ResultActions";
import { ResultCard } from "./ResultCard";
import { ScoreSummary } from "./ScoreSummary";
import { SidePanel } from "./SidePanel";
import { TopBar } from "./TopBar";
import { copy } from "@/lib/copy";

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
 *
 * On opening, the controls rise into place while the map opens behind them.
 * Each guess flies out of the word field's button onto the map. When the game
 * ends, the result rises in where the word field was, once the word has
 * appeared at the centre.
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
  const guessErrorId = useId();
  const streak = useStreak(view.outcome === "won" && date === getTodayDate());

  // Where the latest guess was sent from, for the map to fly it out of.
  const [launchPoint, setLaunchPoint] = useState<Point | null>(null);
  function sendGuess(word: string, from: DOMRect) {
    const screen = rootRef.current?.getBoundingClientRect();
    if (screen) {
      setLaunchPoint({
        x: from.left + from.width / 2 - screen.left,
        y: from.top + from.height / 2 - screen.top,
      });
    }
    return game.submitGuess(word);
  }

  return (
    <div ref={rootRef} className="relative isolate flex h-dvh flex-col overflow-hidden">
      <OrbitMap
        className="absolute inset-0"
        layout={layout}
        guesses={view.guesses}
        latestId={view.latest?.id}
        outcome={view.outcome}
        targetWord={view.targetWord}
        seed={seed}
        launchPoint={launchPoint}
      />

      <TopBar date={date} gameNumber={state.game_number} onShowHelp={() => setDialog("help")} />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse lg:gap-8 lg:px-8 lg:pb-6">
        <main className="flex min-h-0 flex-1 flex-col">
          <motion.div {...rise(ENTRANCE.panels)} className="lg:hidden">
            <ScoreSummary view={view} className="px-5 pt-1" />
          </motion.div>

          {/* Left empty: the map behind it is centred here. */}
          <div ref={stageRef} className="min-h-0 flex-1" />

          <div className="mx-auto w-full max-w-xl px-3 pb-[max(18px,env(safe-area-inset-bottom))] lg:max-w-[560px] lg:px-0 lg:pb-0">
            {playing ? (
              <motion.div
                key="playing"
                {...rise(ENTRANCE.panels)}
                className="relative flex flex-col gap-3.5"
              >
                {/* Above the whole stack, so it never covers the drawer's buttons. */}
                <GuessError
                  id={guessErrorId}
                  error={game.guessError}
                  className="absolute inset-x-1 bottom-full mb-3 lg:inset-x-0"
                />
                <MobileDrawer
                  className="lg:hidden"
                  hints={state.hints}
                  maxHints={view.maxHints}
                  requestingHint={game.hintRequestedAt !== null}
                  guessCount={view.attempts}
                  onShowHints={() => setDialog("hints")}
                  onShowGuesses={() => setDialog("guesses")}
                  onGiveUp={() => setDialog("give-up")}
                />
                <GuessForm
                  className="mx-1 lg:mx-0"
                  submitting={game.submitting}
                  error={game.guessError}
                  errorId={guessErrorId}
                  onSubmit={sendGuess}
                  onEdit={game.clearGuessError}
                />
              </motion.div>
            ) : (
              <motion.div
                key="finished"
                {...rise(resultDelay(view.outcome, game.justFinished))}
                className="flex flex-col gap-3.5"
              >
                <ResultCard
                  className="lg:hidden"
                  view={view}
                  date={date}
                  streak={streak}
                  justFinished={game.justFinished}
                  onShowGuesses={() => setDialog("guesses")}
                />
                <ResultActions
                  className="px-1 lg:px-0"
                  view={view}
                  date={date}
                  gameNumber={state.game_number}
                />
              </motion.div>
            )}
          </div>
        </main>

        <SidePanel
          className="hidden w-[400px] shrink-0 lg:flex"
          view={view}
          date={date}
          streak={streak}
          hints={state.hints}
          hintRequestedAt={game.hintRequestedAt}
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
            requestedAt={game.hintRequestedAt}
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
    return copy.announce.won(view.targetWord ?? "", attemptsLabel(view.attempts));
  }
  if (view.outcome === "gave_up") return copy.announce.gaveUp(view.targetWord ?? "");
  if (!view.latest) return "";

  const score = view.latest.similarity_score;
  return copy.announce.guess(view.latest.word, formatScore(score), getBand(score).label);
}
