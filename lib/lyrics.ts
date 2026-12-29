import {
  LYRICS_FEED_URL,
  MAX_VERSE_LINES,
  MIN_VERSE_LINES,
  MIN_VERSE_WORDS,
  STUDY_SONG_TITLES,
} from "./config";
import { logger } from "./logger";
import { isContentWord, tokenizeWords } from "./score";
import type { FeedSong, LyricsFeed, VerseWindow } from "./types";

const CUE_LINE =
  /^(?:\[.*\]|\(.*measures.*\)|solo|drum solo|outro|outtro|chorus(?:\s*\d+)?(?:\s*->\s*outt?ro)?|verse(?:\s*\d+)?|refrain|bridge|instrumental|hold for .+)$/i;

const CHORD_LINE =
  /^(?:[A-G](?:#|b)?(?:m|maj|min|sus|dim|aug)?\d{0,2})(?:\s*[-,/]\s*[A-G](?:#|b)?(?:m|maj|min|sus|dim|aug)?\d{0,2})+$/i;

export async function fetchLyricsFeed(
  feedUrl = LYRICS_FEED_URL,
): Promise<FeedSong[]> {
  logger.info("fetchLyricsFeed start", { feedUrl });
  const response = await fetch(feedUrl, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    logger.error("fetchLyricsFeed failed", { status: response.status });
    throw new Error(`Lyrics feed returned ${response.status}`);
  }

  const payload = (await response.json()) as LyricsFeed;
  if (!payload || !Array.isArray(payload.songs)) {
    logger.error("fetchLyricsFeed unexpected payload");
    throw new Error("Lyrics feed did not include a songs array");
  }

  const songs = payload.songs.filter(
    (song) => song && song.id && song.title && !song.hidden && isStudySongTitle(song.title),
  );

  if (songs.length === 0) {
    logger.error("fetchLyricsFeed found no study songs");
    throw new Error("None of the study songs were found in the lyrics feed");
  }

  logger.info("fetchLyricsFeed complete", { songCount: songs.length });
  return songs;
}

export function normalizeSongTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

export function isStudySongTitle(title: string): boolean {
  const normalized = normalizeSongTitle(title);

  return STUDY_SONG_TITLES.some((allowed) => {
    const allowedNormalized = normalizeSongTitle(allowed);
    return (
      normalized === allowedNormalized ||
      allowedNormalized.startsWith(`${normalized} `) ||
      normalized.startsWith(`${allowedNormalized} `)
    );
  });
}

export function stripMarkup(line: string): string {
  return line
    .replaceAll("**", "")
    .replaceAll("~~", "")
    .replaceAll("#####", "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSkippableLine(rawLine: string): boolean {
  const line = stripMarkup(rawLine);
  if (!line) {
    return true;
  }

  if (rawLine.trim() === "#####" || rawLine.includes("#####")) {
    return true;
  }

  if (CUE_LINE.test(line) || CHORD_LINE.test(line)) {
    return true;
  }

  if (/^\d+(?:st|nd|rd|th)?frt\b/i.test(line)) {
    return true;
  }

  return tokenizeWords(line).every((token) => !isContentWord(token));
}

export function sungLines(lyrics: string): string[] {
  return lyrics
    .replaceAll("\r\n", "\n")
    .split("\n")
    .map(stripMarkup)
    .filter((line) => !isSkippableLine(line));
}

export function verseWordCount(lines: string[]): number {
  return lines.reduce(
    (count, line) => count + tokenizeWords(line).filter(isContentWord).length,
    0,
  );
}

export function buildVerseWindows(song: FeedSong): VerseWindow[] {
  const lines = sungLines(song.lyrics);
  const windows: VerseWindow[] = [];

  for (let length = MIN_VERSE_LINES; length <= MAX_VERSE_LINES; length += 1) {
    for (let start = 0; start + length <= lines.length; start += 1) {
      const slice = lines.slice(start, start + length);
      if (verseWordCount(slice) < MIN_VERSE_WORDS) {
        continue;
      }

      windows.push({
        songId: song.id,
        songTitle: song.title,
        verseKey: `${song.id}:${start}:${length}`,
        lines: slice,
        text: slice.join("\n"),
      });
    }
  }

  return windows;
}

export function buildCatalog(songs: FeedSong[]): VerseWindow[] {
  return songs.flatMap(buildVerseWindows);
}
