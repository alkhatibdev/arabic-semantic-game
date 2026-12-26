import { describe, expect, it } from "vitest";
import { copy } from "./copy";
import { LONG_WAIT, WAIT_STAGES, describeHintWait } from "./hintWait";

describe("describeHintWait", () => {
  it("has one message for every stage", () => {
    expect(copy.hints.waiting).toHaveLength(WAIT_STAGES.length);
  });

  it("starts with the usual loading message, as most hints arrive at once", () => {
    expect(describeHintWait(0).message).toBe(copy.hints.loading);
    expect(describeHintWait(0).long).toBe(false);
  });

  it("moves on to each message when its stage starts", () => {
    WAIT_STAGES.forEach((start, stage) => {
      expect(describeHintWait(start * 1000).message).toBe(copy.hints.waiting[stage]);
      if (stage > 0) {
        expect(describeHintWait(start * 1000 - 1).message).toBe(copy.hints.waiting[stage - 1]);
      }
    });
  });

  it("keeps the last message however long the wait", () => {
    expect(describeHintWait(10 * 60_000).message).toBe(copy.hints.waiting.at(-1));
  });

  it("counts a long wait from LONG_WAIT", () => {
    expect(describeHintWait(LONG_WAIT * 1000 - 1).long).toBe(false);
    expect(describeHintWait(LONG_WAIT * 1000).long).toBe(true);
  });

  it("treats a negative wait, from a clock that ran behind, as no wait at all", () => {
    expect(describeHintWait(-1500)).toEqual(describeHintWait(0));
  });
});
