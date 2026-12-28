export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function answersMatch(expected: string, given: string): boolean {
  return normalizeAnswer(expected) === normalizeAnswer(given);
}

export function scoreBlanks(expected: string[], given: string[]): boolean {
  if (expected.length !== given.length) {
    return false;
  }

  return expected.every((word, index) => answersMatch(word, given[index] ?? ""));
}

export function tokenizeWords(line: string): string[] {
  return line
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
}

export function isContentWord(token: string): boolean {
  return normalizeAnswer(token).length > 0;
}
