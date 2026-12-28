import { DIFFICULTY_BLANK_RATES, type Difficulty } from "./config";
import { isContentWord, tokenizeWords } from "./score";
import type { BlankedVerse, DisplayLine } from "./types";

export function blankCountFor(wordCount: number, difficulty: Difficulty): number {
  const rate = DIFFICULTY_BLANK_RATES[difficulty];
  return Math.max(1, Math.min(wordCount, Math.round(wordCount * rate)));
}

export function pickBlankIndexes(
  wordCount: number,
  blankCount: number,
  random: () => number = Math.random,
): number[] {
  const indexes = Array.from({ length: wordCount }, (_, index) => index);

  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
  }

  return indexes.slice(0, blankCount).sort((a, b) => a - b);
}

export function blankVerse(
  lines: string[],
  difficulty: Difficulty,
  random: () => number = Math.random,
): BlankedVerse {
  const contentWords: Array<{ lineIndex: number; tokenIndex: number; text: string }> =
    [];
  const tokenized = lines.map((line) => tokenizeWords(line));

  tokenized.forEach((tokens, lineIndex) => {
    tokens.forEach((text, tokenIndex) => {
      if (isContentWord(text)) {
        contentWords.push({ lineIndex, tokenIndex, text });
      }
    });
  });

  const chosen = new Set(
    pickBlankIndexes(
      contentWords.length,
      blankCountFor(contentWords.length, difficulty),
      random,
    ),
  );

  const blanks: string[] = [];
  const blankLookup = new Map<string, number>();

  contentWords.forEach((word, contentIndex) => {
    if (!chosen.has(contentIndex)) {
      return;
    }

    const blankIndex = blanks.length;
    blanks.push(word.text);
    blankLookup.set(`${word.lineIndex}:${word.tokenIndex}`, blankIndex);
  });

  const displayLines: DisplayLine[] = tokenized.map((tokens, lineIndex) => ({
    tokens: tokens.map((text, tokenIndex) => {
      const blankIndex = blankLookup.get(`${lineIndex}:${tokenIndex}`);
      return {
        text,
        blank: blankIndex !== undefined,
        blankIndex: blankIndex ?? null,
      };
    }),
  }));

  return { lines: displayLines, blanks };
}
