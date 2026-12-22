/**
 * What the screen needs to know about a game, derived from the API's state.
 *
 * Pure functions only, so they can be unit tested without React. Two API
 * details shape them:
 *
 * - Giving up stores the secret word as a guess with `is_correct` and
 *   `is_given_up` both true, so `has_won` alone cannot tell a win from a give-up.
 * - That stored answer is not something the player typed, so it is left out of
 *   their guesses and their attempt count.
 */
import type { GameState, Guess, WodHint } from "@/types/game";

export type Outcome = "playing" | "won" | "gave_up";
export type GuessOrder = "closest" | "latest";

export interface GameView {
  outcome: Outcome;
  /** Words the player typed, oldest first. Includes the winning guess. */
  guesses: Guess[];
  /** The player's most recent guess. */
  latest?: Guess;
  /** The player's best guess that is not the answer itself. */
  closest?: Guess;
  /** The secret word, once the game is over. */
  targetWord?: string;
  attempts: number;
  hintsUsed: number;
  maxHints: number;
}

/**
 * The score to show for a guess. The API scores the secret word against itself
 * with the model, which can come out a hair under 100 (99.99999), so the word
 * itself is pinned to 100 here.
 */
export function scoreOf(guess: Guess): number {
  return guess.is_correct ? 100 : guess.similarity_score;
}

function createdAt(guess: Guess): number {
  return Date.parse(guess.created_at);
}

/** Oldest first; ties (same timestamp) fall back to the database id. */
export function byAttempt(a: Guess, b: Guess): number {
  return createdAt(a) - createdAt(b) || a.id - b.id;
}

/** Highest score first; ties put the earlier guess first. */
export function byScore(a: Guess, b: Guess): number {
  return scoreOf(b) - scoreOf(a) || byAttempt(a, b);
}

export function sortGuesses(guesses: Guess[], order: GuessOrder): Guess[] {
  const sorted = [...guesses];
  return order === "closest" ? sorted.sort(byScore) : sorted.sort(byAttempt).reverse();
}

export function getOutcome(state: GameState): Outcome {
  const finishing = state.guesses.find((guess) => guess.is_correct);
  if (finishing?.is_given_up) return "gave_up";
  if (finishing || state.has_won) return "won";
  return "playing";
}

export function describeGame(state: GameState): GameView {
  const outcome = getOutcome(state);
  const guesses = state.guesses.filter((guess) => !guess.is_given_up).sort(byAttempt);
  const misses = guesses.filter((guess) => !guess.is_correct);
  const answer = state.guesses.find((guess) => guess.is_correct);

  return {
    outcome,
    guesses,
    latest: guesses[guesses.length - 1],
    closest: [...misses].sort(byScore)[0],
    targetWord:
      outcome === "playing" ? undefined : (answer?.word ?? state.game_status?.target_word),
    attempts: guesses.length,
    hintsUsed: state.hints.length,
    maxHints: state.max_hints,
  };
}

/**
 * Folds a guess the API just returned into the state.
 *
 * The API answers a repeated word with the guess it already stored, so a guess
 * whose id is already present leaves the list unchanged.
 */
export function applyGuess(state: GameState, guess: Guess): GameState {
  if (state.guesses.some((existing) => existing.id === guess.id)) return state;

  const hasWon = state.has_won || guess.is_correct;
  const status = state.game_status;
  return {
    ...state,
    guesses: [...state.guesses, guess],
    has_won: hasWon,
    game_status: {
      ...status,
      won: hasWon,
      attempts: (status?.attempts ?? 0) + 1,
      target_word: guess.is_correct ? guess.word : status?.target_word,
    },
  };
}

/** Adds a revealed hint; asking again returns the same hint, so it is kept once. */
export function applyHint(state: GameState, hint: WodHint): GameState {
  if (state.hints.some((existing) => existing.hint_order === hint.hint_order)) return state;
  const hints = [...state.hints, hint].sort((a, b) => a.hint_order - b.hint_order);
  return { ...state, hints };
}
