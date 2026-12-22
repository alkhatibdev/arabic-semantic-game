/** Builders for API shapes, shared by the unit tests. Not used by the app. */
import type { GameState, Guess } from "@/types/game";

let nextId = 1;

/** A guess made `minute` minutes into the day. */
export function makeGuess(
  word: string,
  score: number,
  minute: number,
  extra: Partial<Guess> = {}
): Guess {
  return {
    id: nextId++,
    word,
    similarity_score: score,
    cosine_similarity: Math.sqrt(score / 100) * 2 - 1,
    is_correct: false,
    created_at: new Date(Date.UTC(2026, 11, 22, 0, minute)).toISOString(),
    ...extra,
  };
}

export function makeState(guesses: Guess[], extra: Partial<GameState> = {}): GameState {
  const won = guesses.some((guess) => guess.is_correct);
  return {
    challenge_date: "2026-12-22",
    game_number: 12,
    guesses,
    has_won: won,
    game_status: { won, attempts: guesses.length },
    hints: [],
    max_hints: 3,
    ...extra,
  };
}
