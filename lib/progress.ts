import { SESSION_VERSE_COUNT, type Difficulty } from "./config";
import { ensureSchema, getSql } from "./db";
import { buildCatalog, fetchLyricsFeed, isStudySongTitle } from "./lyrics";
import { logger } from "./logger";
import { scoreBlanks } from "./score";
import { buildSessionPrompts } from "./session";
import type {
  AnswerResult,
  DisplayLine,
  ProgressPayload,
  SessionPrompt,
  SessionState,
  SongStats,
} from "./types";

type SessionRow = {
  id: string;
  difficulty: Difficulty;
  started_at: Date | string;
  finished_at: Date | string | null;
  correct_count: number;
  total_count: number;
  current_index: number;
};

type AttemptRow = {
  prompt_index: number;
  song_id: string;
  song_title: string;
  display_json: DisplayLine[] | string;
  blanks_json: string[] | string;
  answers_json: string[] | string | null;
  correct: boolean | null;
};

type StatsRow = {
  song_id: string;
  title: string;
  attempts: number;
  misses: number;
  last_seen_at: Date | string | null;
};

export async function startSession(difficulty: Difficulty): Promise<SessionState> {
  await ensureSchema();
  const sql = getSql();
  logger.info("startSession", { difficulty });

  const [songs, stats] = await Promise.all([fetchLyricsFeed(), listSongStats()]);
  const catalog = buildCatalog(songs);
  const statsBySong = new Map(stats.map((row) => [row.songId, row]));
  const prompts = buildSessionPrompts(
    catalog,
    statsBySong,
    difficulty,
    SESSION_VERSE_COUNT,
  );

  const sessionRows = (await sql`
    insert into study_sessions (difficulty, total_count)
    values (${difficulty}, ${SESSION_VERSE_COUNT})
    returning id, difficulty, started_at, finished_at, correct_count, total_count, current_index
  `) as SessionRow[];

  const session = sessionRows[0];
  if (!session) {
    throw new Error("Failed to create study session");
  }

  for (const prompt of prompts) {
    await sql`
      insert into verse_attempts (
        session_id, prompt_index, song_id, song_title, verse_key, verse_text, display_json, blanks_json
      ) values (
        ${session.id},
        ${prompt.promptIndex},
        ${prompt.songId},
        ${prompt.songTitle},
        ${prompt.verseKey},
        ${prompt.verseText},
        ${JSON.stringify(prompt.displayLines)}::jsonb,
        ${JSON.stringify(prompt.blanks)}::jsonb
      )
    `;
  }

  logger.info("startSession created", { sessionId: session.id, prompts: prompts.length });
  return getSessionState(session.id);
}

export async function getSessionState(sessionId: string): Promise<SessionState> {
  await ensureSchema();
  const session = await getSessionRow(sessionId);
  const finished = Boolean(session.finished_at) || session.current_index >= session.total_count;
  const prompt = finished ? null : await getPrompt(sessionId, session.current_index);

  return {
    id: session.id,
    difficulty: session.difficulty,
    currentIndex: session.current_index,
    total: session.total_count,
    finished,
    correctCount: session.correct_count,
    prompt,
  };
}

export async function submitAnswer(
  sessionId: string,
  answers: string[],
): Promise<AnswerResult> {
  await ensureSchema();
  const sql = getSql();
  const session = await getSessionRow(sessionId);

  if (session.finished_at) {
    throw new Error("This session is already finished");
  }

  const attempt = await getAttemptRow(sessionId, session.current_index);
  if (!attempt) {
    throw new Error("No prompt is waiting for an answer");
  }

  if (attempt.correct !== null) {
    throw new Error("This verse was already scored");
  }

  const expected = parseJsonArray(attempt.blanks_json);
  const given = answers.map((value) => value ?? "");
  const correct = scoreBlanks(expected, given);

  await sql`
    update verse_attempts
    set answers_json = ${JSON.stringify(given)}::jsonb,
        correct = ${correct},
        answered_at = now()
    where session_id = ${sessionId}
      and prompt_index = ${session.current_index}
  `;

  await sql`
    insert into song_stats (song_id, title, attempts, misses, last_seen_at)
    values (
      ${attempt.song_id},
      ${attempt.song_title},
      1,
      ${correct ? 0 : 1},
      now()
    )
    on conflict (song_id) do update
    set title = excluded.title,
        attempts = song_stats.attempts + 1,
        misses = song_stats.misses + ${correct ? 0 : 1},
        last_seen_at = now()
  `;

  const nextIndex = session.current_index + 1;
  const nextCorrect = session.correct_count + (correct ? 1 : 0);
  const finished = nextIndex >= session.total_count;

  await sql`
    update study_sessions
    set current_index = ${nextIndex},
        correct_count = ${nextCorrect},
        finished_at = ${finished ? new Date().toISOString() : null}
    where id = ${sessionId}
  `;

  const prompt = finished ? null : await getPrompt(sessionId, nextIndex);
  logger.info("submitAnswer", { sessionId, correct, nextIndex, finished });

  return {
    correct,
    expected,
    given,
    nextIndex,
    finished,
    prompt,
    correctCount: nextCorrect,
    total: session.total_count,
  };
}

export async function finishSession(sessionId: string): Promise<SessionState> {
  await ensureSchema();
  const sql = getSql();
  const session = await getSessionRow(sessionId);

  if (!session.finished_at && session.current_index >= session.total_count) {
    await sql`
      update study_sessions
      set finished_at = now()
      where id = ${sessionId}
    `;
  }

  logger.info("finishSession", { sessionId });
  return getSessionState(sessionId);
}

export async function getProgress(): Promise<ProgressPayload> {
  await ensureSchema();
  const sql = getSql();
  const sessions = (await sql`
    select id, difficulty, started_at, finished_at, correct_count, total_count, current_index
    from study_sessions
    where finished_at is not null
    order by started_at desc
    limit 30
  `) as SessionRow[];

  const weakest = (await sql`
    select song_id, title, attempts, misses, last_seen_at
    from song_stats
    where attempts > 0
    order by (misses::float / attempts) desc, misses desc, title asc
    limit 30
  `) as StatsRow[];

  return {
    sessions: sessions.map((row) => ({
      id: row.id,
      difficulty: row.difficulty,
      startedAt: toIso(row.started_at),
      finishedAt: row.finished_at ? toIso(row.finished_at) : null,
      correctCount: row.correct_count,
      totalCount: row.total_count,
    })),
    weakestSongs: weakest
      .map(statsRowToRecord)
      .filter((song) => isStudySongTitle(song.title))
      .slice(0, 8),
  };
}

export async function getSessionResults(sessionId: string) {
  await ensureSchema();
  const sql = getSql();
  const session = await getSessionRow(sessionId);
  const misses = (await sql`
    select song_title, verse_text, blanks_json, answers_json
    from verse_attempts
    where session_id = ${sessionId}
      and correct = false
    order by prompt_index asc
  `) as Array<{
    song_title: string;
    verse_text: string;
    blanks_json: string[] | string;
    answers_json: string[] | string | null;
  }>;

  return {
    session: {
      id: session.id,
      difficulty: session.difficulty,
      startedAt: toIso(session.started_at),
      finishedAt: session.finished_at ? toIso(session.finished_at) : null,
      correctCount: session.correct_count,
      totalCount: session.total_count,
      finished: Boolean(session.finished_at) || session.current_index >= session.total_count,
    },
    misses: misses.map((row) => ({
      songTitle: row.song_title,
      verseText: row.verse_text,
      expected: parseJsonArray(row.blanks_json),
      given: row.answers_json ? parseJsonArray(row.answers_json) : [],
    })),
  };
}

async function listSongStats(): Promise<SongStats[]> {
  const sql = getSql();
  const rows = (await sql`
    select song_id, title, attempts, misses, last_seen_at
    from song_stats
  `) as StatsRow[];

  return rows.map(statsRowToRecord);
}

async function getSessionRow(sessionId: string): Promise<SessionRow> {
  const sql = getSql();
  const rows = (await sql`
    select id, difficulty, started_at, finished_at, correct_count, total_count, current_index
    from study_sessions
    where id = ${sessionId}
    limit 1
  `) as SessionRow[];

  if (!rows[0]) {
    throw new Error("Study session not found");
  }

  return rows[0];
}

async function getAttemptRow(
  sessionId: string,
  promptIndex: number,
): Promise<AttemptRow | null> {
  const sql = getSql();
  const rows = (await sql`
    select prompt_index, song_id, song_title, display_json, blanks_json, answers_json, correct
    from verse_attempts
    where session_id = ${sessionId}
      and prompt_index = ${promptIndex}
    limit 1
  `) as AttemptRow[];

  return rows[0] ?? null;
}

async function getPrompt(
  sessionId: string,
  promptIndex: number,
): Promise<SessionPrompt | null> {
  const attempt = await getAttemptRow(sessionId, promptIndex);
  if (!attempt) {
    return null;
  }

  const lines = parseJson(attempt.display_json) as DisplayLine[];
  const blanks = parseJsonArray(attempt.blanks_json);

  return {
    index: attempt.prompt_index,
    songTitle: attempt.song_title,
    lines,
    blankCount: blanks.length,
  };
}

function statsRowToRecord(row: StatsRow): SongStats {
  return {
    songId: row.song_id,
    title: row.title,
    attempts: Number(row.attempts),
    misses: Number(row.misses),
    lastSeenAt: row.last_seen_at ? toIso(row.last_seen_at) : null,
  };
}

function parseJsonArray(value: string[] | string): string[] {
  const parsed = parseJson(value);
  return Array.isArray(parsed) ? parsed.map((item) => String(item)) : [];
}

function parseJson(value: unknown): unknown {
  if (typeof value === "string") {
    return JSON.parse(value);
  }

  return value;
}

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}
