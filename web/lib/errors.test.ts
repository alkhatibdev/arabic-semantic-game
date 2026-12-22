import { describe, expect, it } from "vitest";
import { ApiError } from "./api";
import { describeError, describeHintError, describeLoadError } from "./errors";

describe("describeError", () => {
  it("explains rate limits and lost connections", () => {
    expect(describeError(new ApiError("Too Many Requests", 429), "x")).toContain("تمهّل");
    expect(describeError(new ApiError("Failed to fetch"), "x")).toContain("الاتصال");
  });

  it("never shows the API's English details", () => {
    expect(describeError(new ApiError("Internal Server Error", 500), "حاول مجدداً")).toBe(
      "حاول مجدداً"
    );
    expect(describeError(new Error("boom"), "حاول مجدداً")).toBe("حاول مجدداً");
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
    expect(describeHintError(new ApiError("No hints left", 403), 3)).toContain("3 من 3");
  });

  it("says when a hint could not be prepared", () => {
    expect(describeHintError(new ApiError("Unavailable", 503), 3)).toContain("بعد قليل");
  });
});
