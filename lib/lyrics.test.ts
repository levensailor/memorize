import { describe, expect, it } from "vitest";
import { buildVerseWindows, isSkippableLine, isStudySongTitle, sungLines } from "./lyrics";

const sampleLyrics = `
I didn't find out
You gonna get around, yeah
I didn't want that
You gonna look at me the same

[bridge]

You better get back
I got a cadillac and i'll run you over
I gotta clap back
Imma take none of that I see you waiting

**[solo]**
#####
You're taking all of that
Long hair don't care, it's your agency
`;

describe("lyric parsing", () => {
  it("skips cues, markup-only lines, and page markers", () => {
    expect(isSkippableLine("[bridge]")).toBe(true);
    expect(isSkippableLine("**[solo]**")).toBe(true);
    expect(isSkippableLine("#####")).toBe(true);
    expect(isSkippableLine("I didn't find out")).toBe(false);
  });

  it("keeps sung lines and builds 3-5 line windows", () => {
    const lines = sungLines(sampleLyrics);
    expect(lines[0]).toBe("I didn't find out");
    expect(lines).not.toContain("[bridge]");

    const windows = buildVerseWindows({
      id: "song-1",
      title: "Clap Back",
      lyrics: sampleLyrics,
      hidden: false,
    });

    expect(windows.length).toBeGreaterThan(0);
    expect(windows.every((window) => window.lines.length >= 3 && window.lines.length <= 5)).toBe(
      true,
    );
  });

  it("keeps only the configured study songs", () => {
    expect(isStudySongTitle("Clap Back")).toBe(true);
    expect(isStudySongTitle("humdrum")).toBe(true);
    expect(isStudySongTitle("Humdrum 1")).toBe(true);
    expect(isStudySongTitle("Game of Pricks")).toBe(false);
    expect(isStudySongTitle("Horse Shoes")).toBe(false);
  });
});
