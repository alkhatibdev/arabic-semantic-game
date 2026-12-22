"use client";

import { useGame } from "@/hooks/useGame";
import { GameScreen } from "./GameScreen";
import { ErrorScreen, LoadingScreen } from "./StatusScreens";

/**
 * One day's challenge: loads it, then shows the game. Render it with
 * key={date}, so moving to another day starts from a clean slate.
 */
export function GameBoard({ date }: { date: string }) {
  const game = useGame(date);

  if (game.state) return <GameScreen date={date} state={game.state} game={game} />;
  if (game.loadError) return <ErrorScreen error={game.loadError} onRetry={game.retry} />;
  return <LoadingScreen />;
}
