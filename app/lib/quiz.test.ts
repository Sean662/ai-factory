import { describe, it, expect } from "vitest";
import { isQuizPassed } from "./quiz";

describe("isQuizPassed", () => {
  it("passes a score above the Quiz's own pass mark", () => {
    expect(isQuizPassed(0.6, 0.5)).toBe(true);
  });

  it("fails a score below the Quiz's own pass mark, even if it is over 70%", () => {
    expect(isQuizPassed(0.8, 0.9)).toBe(false);
  });

  it("passes a score that meets the pass mark exactly", () => {
    expect(isQuizPassed(0.7, 0.7)).toBe(true);
    expect(isQuizPassed(3 / 5, 0.6)).toBe(true);
  });

  it("passes everyone when the pass mark is 0", () => {
    expect(isQuizPassed(0, 0)).toBe(true);
  });
});
