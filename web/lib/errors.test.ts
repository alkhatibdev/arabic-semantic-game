import { describe, expect, it } from "vitest";
import { ApiError } from "./api";
import { copy } from "./copy";
import { describeError, describeHintError, describeLoadError } from "./errors";

describe("describeError", () => {
  it("explains rate limits and lost connections", () => {
    expect(describeError(new ApiError("Too Many Requests", 429), "x")).toBe(copy.errors.tooFast);
    expect(describeError(new ApiError("Failed to fetch"), "x")).toBe(copy.errors.offline);
  });

  it("never shows the API's English details", () => {
    expect(describeError(new ApiError("Internal Server Error", 500), "fallback")).toBe("fallback");
    expect(describeError(new Error("boom"), "fallback")).toBe("fallback");
  });
});

describe("describeLoadError", () => {
  it("does not offer a retry for a date with no challenge", () => {
    expect(describeLoadError(new ApiError("Challenge not found", 404)).retryable).toBe(false);
    expect(describeLoadError(new ApiError("Invalid date format", 400)).retryable).toBe(false);
  });

  it("offers a retry for anything that might pass", () => {
    expect(describeLoadError(new ApiError("Bad Gateway", 502)).retryable).toBe(true);
  });
});

describe("describeHintError", () => {
  it("names the hint allowance when it is used up", () => {
    expect(describeHintError(new ApiError("No hints left", 403), 3)).toBe(
      copy.errors.hintsUsedUp(3)
    );
  });

  it("says when a hint could not be prepared", () => {
    expect(describeHintError(new ApiError("Unavailable", 503), 3)).toBe(
      copy.errors.hintUnavailable
    );
  });
});
