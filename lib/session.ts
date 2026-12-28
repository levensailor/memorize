import {
  MISS_WEIGHT_MULTIPLIER,
  SESSION_VERSE_COUNT,
  type Difficulty,
} from "./config";
import { blankVerse } from "./blank";
import type { SongStats, VerseWindow } from "./types";

export type BuiltPrompt = {
  promptIndex: number;
  songId: string;
  songTitle: string;
  verseKey: string;
  verseText: string;
  displayLines: ReturnType<typeof blankVerse>["lines"];
  blanks: string[];
};

export function songWeight(stats: SongStats | undefined): number {
  if (!stats || stats.attempts <= 0) {
    return 1;
  }

  const missRate = stats.misses / stats.attempts;
  return 1 + MISS_WEIGHT_MULTIPLIER * missRate;
}

export function weightedPick<T>(
  items: T[],
  weightOf: (item: T) => number,
  random: () => number = Math.random,
): T {
  const weights = items.map((item) => Math.max(weightOf(item), 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);

  if (items.length === 0) {
    throw new Error("Cannot pick from an empty list");
  }

  if (total <= 0) {
    return items[Math.floor(random() * items.length)] as T;
  }

  let ticket = random() * total;
  for (let index = 0; index < items.length; index += 1) {
    ticket -= weights[index] ?? 0;
    if (ticket <= 0) {
      return items[index] as T;
    }
  }

  return items[items.length - 1] as T;
}

export function selectVerses(
  catalog: VerseWindow[],
  statsBySong: Map<string, SongStats>,
  count = SESSION_VERSE_COUNT,
  random: () => number = Math.random,
): VerseWindow[] {
  if (catalog.length === 0) {
    throw new Error("No lyric verses are available to study");
  }

  const songs = new Map<string, VerseWindow[]>();
  for (const verse of catalog) {
    const list = songs.get(verse.songId) ?? [];
    list.push(verse);
    songs.set(verse.songId, list);
  }

  const songIds = [...songs.keys()];
  const usedKeys = new Set<string>();
  const selected: VerseWindow[] = [];

  while (selected.length < count) {
    const songId = weightedPick(
      songIds,
      (id) => songWeight(statsBySong.get(id)),
      random,
    );
    const windows = songs.get(songId) ?? [];
    const unused = windows.filter((window) => !usedKeys.has(window.verseKey));
    const pool = unused.length > 0 ? unused : windows;
    const verse = pool[Math.floor(random() * pool.length)] as VerseWindow;
    selected.push(verse);
    usedKeys.add(verse.verseKey);

    if (usedKeys.size >= catalog.length) {
      usedKeys.clear();
    }
  }

  return selected;
}

export function buildSessionPrompts(
  catalog: VerseWindow[],
  statsBySong: Map<string, SongStats>,
  difficulty: Difficulty,
  count = SESSION_VERSE_COUNT,
  random: () => number = Math.random,
): BuiltPrompt[] {
  return selectVerses(catalog, statsBySong, count, random).map((verse, index) => {
    const blanked = blankVerse(verse.lines, difficulty, random);
    return {
      promptIndex: index,
      songId: verse.songId,
      songTitle: verse.songTitle,
      verseKey: verse.verseKey,
      verseText: verse.text,
      displayLines: blanked.lines,
      blanks: blanked.blanks,
    };
  });
}
