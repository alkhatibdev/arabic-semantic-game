"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";
import {
  ApiError,
  getGameState,
  giveUp as requestGiveUp,
  provideWodHint,
  submitGuess as requestGuess,
} from "@/lib/api";
import { describeError, describeHintError, describeLoadError, type LoadError } from "@/lib/errors";
import { applyGuess, applyHint } from "@/lib/game";
import { getUserId } from "@/lib/session";
import { getTodayDate, sendGAEvent } from "@/lib/utils";
import type { GameState } from "@/types/game";
import { copy } from "@/lib/copy";

/**
 * Loads one day's game for this browser's player, and owns every request that
 * changes it. Components get the state and call the actions; they never talk
 * to the API themselves.
 */
export function useGame(date: string) {
  const router = useRouter();
  const { showToast } = useToast();

  // getUserId() reads localStorage, so it only runs on the client. The server
  // render and the first client render both show the loading state.
  const [userId] = useState(() => (typeof window === "undefined" ? "" : getUserId()));
  // Null until loaded. With no state and no loadError, the game is loading.
  const [state, setState] = useState<GameState | null>(null);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [guessError, setGuessError] = useState<string | null>(null);
  /**
   * When the hint on its way was asked for, or null when none is. A time
   * rather than a flag, so the wait's messages stay in step when the hints
   * pop-up is closed and opened again.
   */
  const [hintRequestedAt, setHintRequestedAt] = useState<number | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);
  /** The game ended during this visit, rather than being loaded already over. */
  const [justFinished, setJustFinished] = useState(false);

  useEffect(() => {
    if (!userId || !date) return;
    let cancelled = false;

    async function load() {
      // Future challenges do not exist yet: send the player to today's.
      if (date > getTodayDate()) {
        router.replace("/");
        return;
      }

      try {
        const loaded = await getGameState(date, userId);
        if (!cancelled) setState(loaded);
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 403) {
          router.replace("/");
          return;
        }
        setLoadError(describeLoadError(error));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [userId, date, router, loadAttempt]);

  const retry = useCallback(() => {
    setLoadError(null);
    setLoadAttempt((n) => n + 1);
  }, []);
  const clearGuessError = useCallback(() => setGuessError(null), []);

  /** Resolves to true when the guess was recorded, so the form knows to clear. */
  const submitGuess = useCallback(
    async (word: string): Promise<boolean> => {
      const trimmed = word.trim();
      if (!state || !trimmed || submitting) return false;

      setSubmitting(true);
      setGuessError(null);
      try {
        const guess = await requestGuess({ user_id: userId, challenge_date: date, word: trimmed });
        if (state.guesses.some((existing) => existing.id === guess.id)) {
          showToast(copy.errors.repeatedGuess, "warning");
        }
        setState((current) => (current ? applyGuess(current, guess) : current));

        if (guess.is_correct) {
          setJustFinished(true);
          sendGAEvent("win", {
            game_number: state.game_number,
            attempts: (state.game_status?.attempts ?? 0) + 1,
          });
        } else {
          sendGAEvent("guess", { game_number: state.game_number });
        }
        return true;
      } catch (error) {
        setGuessError(describeError(error, copy.errors.guessFailed));
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [state, submitting, userId, date, showToast]
  );

  const giveUp = useCallback(async () => {
    if (!state || submitting) return;

    setSubmitting(true);
    setGuessError(null);
    try {
      const answer = await requestGiveUp({ user_id: userId, challenge_date: date });
      setState((current) => (current ? applyGuess(current, answer) : current));
      setJustFinished(true);
      sendGAEvent("give_up", {
        game_number: state.game_number,
        attempts: state.game_status?.attempts ?? 0,
      });
    } catch (error) {
      showToast(describeError(error, copy.errors.giveUpFailed), "error");
    } finally {
      setSubmitting(false);
    }
  }, [state, submitting, userId, date, showToast]);

  const requestHint = useCallback(async () => {
    if (!state || hintRequestedAt !== null) return;

    setHintRequestedAt(Date.now());
    setHintError(null);
    try {
      const hint = await provideWodHint(date, userId);
      setState((current) => (current ? applyHint(current, hint) : current));
      sendGAEvent("hint_used", { game_number: state.game_number, hint_order: hint.hint_order });
    } catch (error) {
      setHintError(describeHintError(error, state.max_hints));
    } finally {
      setHintRequestedAt(null);
    }
  }, [state, hintRequestedAt, userId, date]);

  return {
    state,
    loadError,
    retry,
    submitting,
    guessError,
    clearGuessError,
    submitGuess,
    giveUp,
    hintRequestedAt,
    hintError,
    requestHint,
    justFinished,
  };
}

export type GameController = ReturnType<typeof useGame>;
