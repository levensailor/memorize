export const APP_NAME = process.env.APP_NAME?.trim() || "Memorize";
export const APP_AUTHOR = "Jeff Levensailor";
export const SESSION_VERSE_COUNT = Number(process.env.SESSION_VERSE_COUNT || 50);
export const MIN_VERSE_LINES = 3;
export const MAX_VERSE_LINES = 5;
export const MIN_VERSE_WORDS = 8;
export const DEFAULT_LYRICS_FEED_URL =
  "https://crutch-ios.vercel.app/api/public/lyrics";
export const LYRICS_FEED_URL =
  process.env.LYRICS_FEED_URL?.trim() || DEFAULT_LYRICS_FEED_URL;

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_BLANK_RATES: Record<Difficulty, number> = {
  easy: 0.25,
  medium: 0.5,
  hard: 0.8,
};

export const STUDY_SONG_TITLES = [
  "Clap Back",
  "Pete Davidson",
  "Start a Fire",
  "All Alone and Tired",
  "I Always Have to Win",
  "Roanoke",
  "Golden Retriever",
  "Humdrum 1",
  "Ballenciaga",
  "Dreamcatcher",
] as const;

export const MISS_WEIGHT_MULTIPLIER = 3;
export const LOG_MAX_BYTES = 1024 * 1024;
export const LOG_BACKUP_COUNT = 3;
export const LOG_FILE_NAME = "memorize.log";
