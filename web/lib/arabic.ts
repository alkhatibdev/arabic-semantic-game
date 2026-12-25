/**
 * Arabic text helpers.
 *
 * Arabic counts nouns with six plural forms (zero, one, two, few, many,
 * other), so "3 محاولات" but "11 محاولة". Intl.PluralRules knows which form a
 * number takes; the words are in lib/copy.ts.
 */

import { copy } from "./copy";

type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const pluralRules = new Intl.PluralRules("ar");

/** Picks the right form for `count`. `{n}` in a form is replaced by the number. */
export function plural(count: number, forms: PluralForms): string {
  const form = forms[pluralRules.select(count)] ?? forms.other;
  return form.replace("{n}", String(count));
}

/** "محاولة واحدة", "محاولتين", "3 محاولات", "11 محاولة" */
export function attemptsLabel(count: number): string {
  return plural(count, copy.counts.attempts);
}

/** "لا تلميحات متبقية", "تلميح واحد متبقٍ", "تلميحان متبقيان", "3 تلميحات متبقية" */
export function hintsLeftLabel(count: number): string {
  return plural(count, copy.counts.hintsLeft);
}

/** "دون تلميحات", "بتلميح واحد", "بتلميحين", "بـ3 تلميحات" */
export function hintsUsedLabel(count: number): string {
  return plural(count, copy.counts.hintsUsed);
}

/** "يوم واحد", "يومان", "3 أيام", "11 يوماً", "100 يوم" */
export function daysLabel(count: number): string {
  return plural(count, copy.counts.days);
}
