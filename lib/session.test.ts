import { describe, expect, it } from "vitest";
import { blankCountFor, blankVerse } from "./blank";
import { selectVerses, songWeight } from "./session";
import type { SongStats, VerseWindow } from "./types";

function verse(songId: string, key: string): VerseWindow {
  return {
    songId,
    songTitle: songId,
    verseKey: key,
    lines: ["one two three", "four five six", "seven eight nine"],
    text: "one two three\nfour five six\nseven eight nine",
  };
}

describe("blanking", () => {
  it("uses fewer blanks on easy than hard", () => {
    expect(blankCountFor(20, "easy")).toBe(5);
    expect(blankCountFor(20, "medium")).toBe(10);
    expect(blankCountFor(20, "hard")).toBe(16);
  });

  it("always leaves at least one blank", () => {
    const blanked = blankVerse(["hello there friend", "and again now", "last line here"], "easy", () => 0);
    expect(blanked.blanks.length).toBeGreaterThan(0);
  });
});

describe("weighted selection", () => {
  it("gives missed songs more weight", () => {
    const missed: SongStats = {
      songId: "a",
      title: "A",
      attempts: 10,
      misses: 8,
      lastSeenAt: null,
    };
    const solid: SongStats = {
      songId: "b",
      title: "B",
      attempts: 10,
      misses: 1,
      lastSeenAt: null,
    };

    expect(songWeight(missed)).toBeGreaterThan(songWeight(solid));
    expect(songWeight(undefined)).toBe(1);
  });

  it("draws the requested number of verses", () => {
    const catalog = [verse("a", "a:0"), verse("b", "b:0"), verse("c", "c:0")];
    const selected = selectVerses(catalog, new Map(), 50, () => 0.2);
    expect(selected).toHaveLength(50);
  });
});
