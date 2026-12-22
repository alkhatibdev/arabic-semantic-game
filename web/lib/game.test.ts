import { describe, expect, it } from "vitest";
import { applyGuess, applyHint, describeGame, getOutcome, scoreOf, sortGuesses } from "./game";
import { makeGuess, makeState } from "@/test/builders";

describe("getOutcome", () => {
  it("is playing until the word is found", () => {
    expect(getOutcome(makeState([makeGuess("قلم", 61, 1)]))).toBe("playing");
  });

  it("is won when a guess is the word", () => {
    const state = makeState([
      makeGuess("قلم", 61, 1),
      makeGuess("كتاب", 100, 2, { is_correct: true }),
    ]);
    expect(getOutcome(state)).toBe("won");
  });

  it("tells a give-up from a win, though both store the word as correct", () => {
    const answer = makeGuess("كتاب", 100, 2, { is_correct: true, is_given_up: true });
    const state = makeState([makeGuess("قلم", 61, 1), answer]);
    expect(state.has_won).toBe(true);
    expect(getOutcome(state)).toBe("gave_up");
  });
});

describe("describeGame", () => {
  it("summarises a game in progress", () => {
    const pen = makeGuess("قلم", 61, 1);
    const reading = makeGuess("قراءة", 71.8, 2);
    const car = makeGuess("سيارة", 37.5, 3);
    const view = describeGame(makeState([car, reading, pen])); // API order is not time order

    expect(view.outcome).toBe("playing");
    expect(view.guesses.map((g) => g.word)).toEqual(["قلم", "قراءة", "سيارة"]);
    expect(view.latest?.word).toBe("سيارة");
    expect(view.closest?.word).toBe("قراءة");
    expect(view.attempts).toBe(3);
    expect(view.targetWord).toBeUndefined();
  });

  it("keeps the winning guess, but not as the closest miss", () => {
    const view = describeGame(
      makeState([makeGuess("قراءة", 71.8, 1), makeGuess("كتاب", 99.99999, 2, { is_correct: true })])
    );
    expect(view.outcome).toBe("won");
    expect(view.attempts).toBe(2);
    expect(view.closest?.word).toBe("قراءة");
    expect(view.targetWord).toBe("كتاب");
  });

  it("leaves the revealed answer out of the player's guesses after giving up", () => {
    const view = describeGame(
      makeState([
        makeGuess("قلم", 61, 1),
        makeGuess("كتاب", 100, 2, { is_correct: true, is_given_up: true }),
      ])
    );
    expect(view.outcome).toBe("gave_up");
    expect(view.guesses.map((g) => g.word)).toEqual(["قلم"]);
    expect(view.attempts).toBe(1);
    expect(view.targetWord).toBe("كتاب");
  });

  it("orders guesses made in the same instant by id", () => {
    const first = makeGuess("أ", 30, 5);
    const second = makeGuess("ب", 40, 5);
    expect(describeGame(makeState([second, first])).guesses).toEqual([first, second]);
  });
});

describe("scoreOf", () => {
  it("pins the word itself to 100, whatever the model's rounding", () => {
    expect(scoreOf(makeGuess("كتاب", 99.99999, 1, { is_correct: true }))).toBe(100);
    expect(scoreOf(makeGuess("قلم", 61.2, 1))).toBe(61.2);
  });
});

describe("sortGuesses", () => {
  const pen = makeGuess("قلم", 61, 1);
  const reading = makeGuess("قراءة", 71.8, 2);
  const car = makeGuess("سيارة", 37.5, 3);

  it("sorts closest first", () => {
    expect(sortGuesses([pen, reading, car], "closest")).toEqual([reading, pen, car]);
  });

  it("sorts newest first", () => {
    expect(sortGuesses([pen, reading, car], "latest")).toEqual([car, reading, pen]);
  });

  it("puts the word itself first even when the model scored it under 100", () => {
    const word = makeGuess("كتاب", 99.99999, 4, { is_correct: true });
    const synonym = makeGuess("مؤلَّف", 99.999995, 3);
    expect(sortGuesses([synonym, word], "closest")[0]).toBe(word);
  });

  it("does not change the list it was given", () => {
    const guesses = [pen, reading, car];
    sortGuesses(guesses, "closest");
    expect(guesses).toEqual([pen, reading, car]);
  });
});

describe("applyGuess", () => {
  it("adds a new guess and counts the attempt", () => {
    const state = makeState([makeGuess("قلم", 61, 1)]);
    const next = applyGuess(state, makeGuess("قراءة", 71.8, 2));
    expect(next.guesses).toHaveLength(2);
    expect(next.game_status?.attempts).toBe(2);
    expect(next.has_won).toBe(false);
  });

  it("ignores a word guessed before, which the API returns again", () => {
    const pen = makeGuess("قلم", 61, 1);
    const state = makeState([pen]);
    expect(applyGuess(state, pen)).toBe(state);
  });

  it("records a win and the word", () => {
    const next = applyGuess(makeState([]), makeGuess("كتاب", 100, 1, { is_correct: true }));
    expect(next.has_won).toBe(true);
    expect(next.game_status).toMatchObject({ won: true, attempts: 1, target_word: "كتاب" });
    expect(getOutcome(next)).toBe("won");
  });

  it("records a give-up as over, but not as a win", () => {
    const answer = makeGuess("كتاب", 100, 2, { is_correct: true, is_given_up: true });
    const next = applyGuess(makeState([makeGuess("قلم", 61, 1)]), answer);
    expect(getOutcome(next)).toBe("gave_up");
  });
});

describe("applyHint", () => {
  it("adds hints in order and keeps each once", () => {
    let state = makeState([]);
    state = applyHint(state, { hint_order: 2, hint_text: "ثاني" });
    state = applyHint(state, { hint_order: 1, hint_text: "أول" });
    state = applyHint(state, { hint_order: 2, hint_text: "ثاني" });
    expect(state.hints.map((hint) => hint.hint_order)).toEqual([1, 2]);
  });
});
