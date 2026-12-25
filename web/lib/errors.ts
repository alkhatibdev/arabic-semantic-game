/**
 * Which message a failed request shows; the words are in lib/copy.ts.
 *
 * The API's error details are English and written for developers, so they are
 * never shown to players. Each action passes its own message for anything not
 * covered here.
 */
import { ApiError } from "./api";
import { copy } from "./copy";

export function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return copy.errors.tooFast;
    if (error.status === undefined) return copy.errors.offline;
  }
  return fallback;
}

export interface LoadError {
  message: string;
  /** False when trying again cannot help, such as a date with no challenge. */
  retryable: boolean;
}

export function describeLoadError(error: unknown): LoadError {
  // 404: a date before the game launched. 400: not a date at all.
  if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
    return { message: copy.errors.noWord, retryable: false };
  }
  return { message: describeError(error, copy.errors.loadFailed), retryable: true };
}

export function describeHintError(error: unknown, maxHints: number): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return copy.errors.hintsUsedUp(maxHints);
    if (error.status === 404) return copy.errors.noHints;
    // The hint could not be written just now; no hint was used up.
    if (error.status === 503) return copy.errors.hintUnavailable;
  }
  return describeError(error, copy.errors.hintFailed);
}
