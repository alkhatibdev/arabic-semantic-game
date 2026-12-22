"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import GuessInput from "@/components/GuessInput";
import GuessList from "@/components/GuessList";
import WinModal from "@/components/modals/WinModal";
import Navigation from "@/components/Navigation";
import { getUserId } from "@/lib/session";
import { getGameState, giveUp, submitGuess, provideWodHint } from "@/lib/api";
import { GameState, Guess, WodHint } from "@/types/game";
import { ApiError } from "@/lib/api";
import Hero from "@/components/Hero";
import WinCard from "@/components/WinCard";
import IconSpinner from "./icons/IconSpinner";
import { FLAG_GIVEUP, getTodayDateUTC, sendGAEvent } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

interface GameBoardProps {
  date: string;
}

export default function GameBoard({ date }: GameBoardProps) {
  const router = useRouter();
  const { showToast } = useToast();

  // Resolved in a lazy initializer: getUserId() touches localStorage, so it is
  // guarded for SSR, and both server and first client render show the loading
  // state while gameState is still null.
  const [userId] = useState<string>(() => (typeof window === "undefined" ? "" : getUserId()));
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWinModal, setShowWinModal] = useState(false);
  const [hints, setHints] = useState<WodHint[]>([]);
  const [requestingHint, setRequestingHint] = useState(false);
  const [hintError, setHintError] = useState<string | null>(null);

  const maxHints = gameState?.max_hints ?? 3;

  useEffect(() => {
    async function loadGameState() {
      if (!userId || !date) return;

      // Check if trying to access future date
      const today = getTodayDateUTC();
      if (date > today) {
        // Redirect to homepage for future dates
        router.push("/");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const state = await getGameState(date, userId);
        setGameState(state);
        // Extract hints from game state
        if (state.hints && state.hints.length > 0) {
          setHints(state.hints);
        }
      } catch (err) {
        // If it's a 403 error (future date), redirect to home
        if (err instanceof ApiError && err.status === 403) {
          router.push("/");
          return;
        }
        setError(err instanceof Error ? err.message : "فشل تحميل حالة اللعبة");
      } finally {
        setLoading(false);
      }
    }

    loadGameState();
  }, [userId, date, router]);

  const handleGuessSubmit = async (word: string) => {
    if (!userId || !date || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      let newGuess: Guess;

      if (word && word.trim() && word.trim() !== FLAG_GIVEUP) {
        newGuess = await submitGuess({
          user_id: userId,
          challenge_date: date,
          word: word,
        });
      } else {
        newGuess = await giveUp({
          user_id: userId,
          challenge_date: date,
        });
      }

      // Check if guess already exists before updating state
      const isDuplicate = gameState?.guesses.some((guess) => guess.id === newGuess.id);

      if (isDuplicate) {
        showToast("لقد خمنت هذه الكلمة من قبل", "warning");
      }

      // Update game state with new guess
      setGameState((prev) => {
        if (!prev) return prev;

        const guessExists = prev.guesses.some((guess) => guess.id === newGuess.id);
        const updatedGuesses = guessExists
          ? prev.guesses
          : [newGuess, ...prev.guesses].sort((a, b) => b.similarity_score - a.similarity_score);

        const hasWon = newGuess.is_correct || prev.has_won;

        return {
          ...prev,
          guesses: updatedGuesses,
          has_won: hasWon,
          game_status: prev.game_status
            ? {
                ...prev.game_status,
                won: hasWon,
                attempts: prev.game_status.attempts + 1,
                target_word: newGuess.is_correct ? newGuess.word : prev.game_status.target_word,
              }
            : {
                won: hasWon,
                attempts: 1,
                target_word: newGuess.is_correct ? newGuess.word : undefined,
              },
        };
      });

      if (newGuess.is_given_up) {
        sendGAEvent("give_up", {
          game_number: gameState?.game_number,
          attempts: gameState?.game_status?.attempts ?? 0,
        });
      } else if (newGuess.is_correct) {
        sendGAEvent("win", {
          game_number: gameState?.game_number,
          attempts: (gameState?.game_status?.attempts ?? 0) + 1,
        });
      } else {
        sendGAEvent("guess", { game_number: gameState?.game_number });
      }

      // Show win modal if user just won
      if (newGuess.is_correct) {
        setTimeout(() => setShowWinModal(true), 500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل إرسال التخمين");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestHint = async () => {
    if (!userId || !date || requestingHint) return;

    setRequestingHint(true);
    setHintError(null);

    try {
      const newHint = await provideWodHint(date, userId);
      // A repeated request returns the same hint again; show it once.
      setHints((prev) =>
        prev.some((h) => h.hint_order === newHint.hint_order) ? prev : [...prev, newHint]
      );
      sendGAEvent("hint_used", {
        game_number: gameState?.game_number,
        hint_order: newHint.hint_order,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          setHintError(`لقد استخدمت جميع التلميحات المتاحة (${maxHints}/${maxHints})`);
        } else if (err.status === 404) {
          setHintError("لا توجد تلميحات متاحة لهذا التحدي");
        } else if (err.status === 503) {
          // The hint could not be written just now. No hint was used up.
          setHintError("تعذّر تجهيز تلميح الآن، حاول مرة أخرى بعد قليل");
        } else {
          setHintError(err.message || "فشل الحصول على التلميح");
        }
      } else {
        setHintError(err instanceof Error ? err.message : "فشل الحصول على التلميح");
      }
    } finally {
      setRequestingHint(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800">
        <div className="text-center" dir="rtl">
          <div className="text-2xl mb-2">
            <IconSpinner />
          </div>
          <div className="text-gray-600 dark:text-gray-300">جاري التحميل...</div>
        </div>
      </div>
    );
  }

  if (error && !gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800">
        <div
          className="bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 rounded-lg p-6 max-w-md"
          dir="rtl"
        >
          <div className="text-2xl mb-2">❌</div>
          <div className="text-red-700 dark:text-red-400 font-semibold">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-slate-900 dark:to-slate-800 py-8 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <Hero gameState={gameState} />

        <Navigation currentDate={date} />

        <WinCard gameState={gameState} />

        <GuessInput
          onSubmit={handleGuessSubmit}
          submitting={submitting}
          gameState={gameState}
          hints={hints}
          onRequestHint={handleRequestHint}
          requestingHint={requestingHint}
          hintError={hintError}
          maxHints={maxHints}
        />

        {error && gameState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 text-red-700 dark:text-red-400 text-center"
            dir="rtl"
          >
            {error}
          </motion.div>
        )}

        {gameState && <GuessList guesses={gameState.guesses} />}

        {showWinModal && gameState?.game_status && gameState?.has_won && (
          <WinModal
            gameStatus={gameState.game_status}
            gameNumber={gameState.game_number}
            onClose={() => setShowWinModal(false)}
          />
        )}
      </motion.div>
    </div>
  );
}
