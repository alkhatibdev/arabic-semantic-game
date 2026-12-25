import { describe, expect, it } from "vitest";
import { attemptsLabel, daysLabel, hintsLeftLabel, hintsUsedLabel } from "./arabic";

describe("Arabic counted nouns", () => {
  it.each([
    [1, "محاولة واحدة"],
    [2, "محاولتين"],
    [3, "3 محاولات"],
    [10, "10 محاولات"],
    [11, "11 محاولة"],
    [100, "100 محاولة"],
  ])("attemptsLabel(%d) is %s", (count, label) => {
    expect(attemptsLabel(count)).toBe(label);
  });

  it.each([
    [0, "لا تلميحات متبقية"],
    [1, "تلميح واحد متبقٍ"],
    [2, "تلميحان متبقيان"],
    [3, "3 تلميحات متبقية"],
    [11, "11 تلميحاً متبقياً"],
  ])("hintsLeftLabel(%d) is %s", (count, label) => {
    expect(hintsLeftLabel(count)).toBe(label);
  });

  it.each([
    [0, "دون تلميحات"],
    [1, "بتلميح واحد"],
    [2, "بتلميحين"],
    [3, "بـ3 تلميحات"],
  ])("hintsUsedLabel(%d) is %s", (count, label) => {
    expect(hintsUsedLabel(count)).toBe(label);
  });

  it.each([
    [1, "يوم واحد"],
    [2, "يومان"],
    [3, "3 أيام"],
    [11, "11 يوماً"],
    [100, "100 يوم"],
  ])("daysLabel(%d) is %s", (count, label) => {
    expect(daysLabel(count)).toBe(label);
  });
});
