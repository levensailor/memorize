import type { Difficulty } from "./config";

export type FeedSong = {
  id: string;
  title: string;
  lyrics: string;
  hidden: boolean;
};

export type LyricsFeed = {
  songs: FeedSong[];
};

export type VerseWindow = {
  songId: string;
  songTitle: string;
  verseKey: string;
  lines: string[];
  text: string;
};

export type DisplayToken = {
  text: string;
  blank: boolean;
  blankIndex: number | null;
};

export type DisplayLine = {
  tokens: DisplayToken[];
};

export type BlankedVerse = {
  lines: DisplayLine[];
  blanks: string[];
};

export type SongStats = {
  songId: string;
  title: string;
  attempts: number;
  misses: number;
  lastSeenAt: string | null;
};

export type SessionPrompt = {
  index: number;
  songTitle: string;
  lines: DisplayLine[];
  blankCount: number;
};

export type SessionState = {
  id: string;
  difficulty: Difficulty;
  currentIndex: number;
  total: number;
  finished: boolean;
  correctCount: number;
  prompt: SessionPrompt | null;
};

export type AnswerResult = {
  correct: boolean;
  expected: string[];
  given: string[];
  nextIndex: number;
  finished: boolean;
  prompt: SessionPrompt | null;
  correctCount: number;
  total: number;
};

export type ProgressSession = {
  id: string;
  difficulty: Difficulty;
  startedAt: string;
  finishedAt: string | null;
  correctCount: number;
  totalCount: number;
};

export type ProgressPayload = {
  sessions: ProgressSession[];
  weakestSongs: SongStats[];
};
