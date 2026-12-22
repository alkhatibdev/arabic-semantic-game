/**
 * Arabic messages for failed requests.
 *
 * The API's error details are English and written for developers, so they are
 * never shown to players. Each action passes its own message for anything not
 * covered here.
 */
import { ApiError } from "./api";

export function describeError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return "تمهّل قليلاً: أرسلت طلبات كثيرة بسرعة. حاول بعد دقيقة.";
    if (error.status === undefined) return "تعذّر الاتصال بالخادم. تحقّق من اتصالك وحاول مجدداً.";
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
    return { message: "لا يوجد تحدٍّ في هذا التاريخ.", retryable: false };
  }
  return { message: describeError(error, "تعذّر تحميل التحدي. حاول مجدداً."), retryable: true };
}

export function describeHintError(error: unknown, maxHints: number): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return `استخدمت كل التلميحات المتاحة (${maxHints} من ${maxHints}).`;
    if (error.status === 404) return "لا توجد تلميحات لهذا التحدي.";
    // The hint could not be written just now; no hint was used up.
    if (error.status === 503) return "تعذّر تجهيز تلميح الآن. حاول مجدداً بعد قليل.";
  }
  return describeError(error, "تعذّر الحصول على التلميح. حاول مجدداً.");
}
