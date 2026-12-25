/**
 * Arabic text helpers.
 *
 * Arabic counts nouns with six plural forms (zero, one, two, few, many,
 * other), so "3 محاولات" but "11 محاولة". Intl.PluralRules knows which form a
 * number takes; callers supply the words.
 */

type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

const pluralRules = new Intl.PluralRules("ar");

/** Picks the right form for `count`. `{n}` in a form is replaced by the number. */
export function plural(count: number, forms: PluralForms): string {
  const form = forms[pluralRules.select(count)] ?? forms.other;
  return form.replace("{n}", String(count));
}

/** "محاولة واحدة", "محاولتين", "3 محاولات", "11 محاولة" */
export function attemptsLabel(count: number): string {
  return plural(count, {
    one: "محاولة واحدة",
    two: "محاولتين",
    few: "{n} محاولات",
    other: "{n} محاولة",
  });
}

/** "لا تلميحات متبقية", "تلميح واحد متبقٍ", "تلميحان متبقيان", "3 تلميحات متبقية" */
export function hintsLeftLabel(count: number): string {
  return plural(count, {
    zero: "لا تلميحات متبقية",
    one: "تلميح واحد متبقٍ",
    two: "تلميحان متبقيان",
    few: "{n} تلميحات متبقية",
    other: "{n} تلميحاً متبقياً",
  });
}

/** "دون تلميحات", "بتلميح واحد", "بتلميحين", "بـ3 تلميحات" */
export function hintsUsedLabel(count: number): string {
  return plural(count, {
    zero: "دون تلميحات",
    one: "بتلميح واحد",
    two: "بتلميحين",
    few: "بـ{n} تلميحات",
    other: "بـ{n} تلميحاً",
  });
}

/** "يوم واحد", "يومان", "3 أيام", "11 يوماً", "100 يوم" */
export function daysLabel(count: number): string {
  return plural(count, {
    one: "يوم واحد",
    two: "يومان",
    few: "{n} أيام",
    many: "{n} يوماً",
    other: "{n} يوم",
  });
}
