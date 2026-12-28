import { describe, expect, it } from "vitest";
import { answersMatch, normalizeAnswer, scoreBlanks } from "./score";

describe("normalizeAnswer", () => {
  it("ignores capitalization and punctuation", () => {
    expect(normalizeAnswer("Don't!")).toBe("dont");
    expect(normalizeAnswer("  HELLO,   world. ")).toBe("hello world");
  });
});

describe("answersMatch", () => {
  it("treats sung contractions as equal after stripping punctuation", () => {
    expect(answersMatch("don't", "Dont")).toBe(true);
    expect(answersMatch("I'm", "im")).toBe(true);
  });

  it("still requires the same letters", () => {
    expect(answersMatch("fire", "fair")).toBe(false);
  });
});

describe("scoreBlanks", () => {
  it("requires every blank in order", () => {
    expect(scoreBlanks(["hello", "world"], ["Hello", "WORLD!"])).toBe(true);
    expect(scoreBlanks(["hello", "world"], ["world", "hello"])).toBe(false);
  });
});
