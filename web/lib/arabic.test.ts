import { describe, expect, it } from "vitest";
import { attemptsLabel, daysLabel, hintsLeftLabel, hintsUsedLabel, plural } from "./arabic";
import { copy } from "./copy";

// The words are copy and can change; these tests check which form a number takes.
const FORMS = {
  zero: "zero {n}",
  one: "one {n}",
  two: "two {n}",
  few: "few {n}",
  many: "many {n}",
  other: "other {n}",
};

describe("plural", () => {
  it.each([
    [0, "zero 0"],
    [1, "one 1"],
    [2, "two 2"],
    [3, "few 3"],
    [10, "few 10"],
    [11, "many 11"],
    [99, "many 99"],
    [100, "other 100"],
    [103, "few 103"],
  ])("%d takes the form %s", (count, form) => {
    expect(plural(count, FORMS)).toBe(form);
  });

  it("falls back to other for a form the words leave out", () => {
    expect(plural(11, { one: "one", other: "{n} other" })).toBe("11 other");
  });
});

describe("counted words", () => {
  it.each([0, 1, 2, 3, 11, 100])("take their words from the copy file (%d)", (count) => {
    expect(attemptsLabel(count)).toBe(plural(count, copy.counts.attempts));
    expect(hintsLeftLabel(count)).toBe(plural(count, copy.counts.hintsLeft));
    expect(hintsUsedLabel(count)).toBe(plural(count, copy.counts.hintsUsed));
    expect(daysLabel(count)).toBe(plural(count, copy.counts.days));
  });
});
