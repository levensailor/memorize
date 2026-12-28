import { neon } from "@neondatabase/serverless";
import { logger } from "./logger";

type SqlClient = ReturnType<typeof neon>;

let sqlClient: SqlClient | null = null;
let schemaReady: Promise<void> | null = null;

export function getSql(): SqlClient {
  if (!sqlClient) {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error("DATABASE_URL is required to store study progress.");
    }

    sqlClient = neon(databaseUrl);
  }

  return sqlClient;
}

export async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = applySchema().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }

  await schemaReady;
}

async function applySchema(): Promise<void> {
  const sql = getSql();
  logger.info("ensureSchema start");

  await sql`create extension if not exists pgcrypto`;
  await sql`
    create table if not exists study_sessions (
      id uuid primary key default gen_random_uuid(),
      difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
      started_at timestamptz not null default now(),
      finished_at timestamptz,
      correct_count integer not null default 0,
      total_count integer not null default 50,
      current_index integer not null default 0
    )
  `;
  await sql`
    create table if not exists verse_attempts (
      id uuid primary key default gen_random_uuid(),
      session_id uuid not null references study_sessions(id) on delete cascade,
      prompt_index integer not null,
      song_id text not null,
      song_title text not null,
      verse_key text not null,
      verse_text text not null,
      display_json jsonb not null,
      blanks_json jsonb not null,
      answers_json jsonb,
      correct boolean,
      answered_at timestamptz,
      unique (session_id, prompt_index)
    )
  `;
  await sql`
    create table if not exists song_stats (
      song_id text primary key,
      title text not null,
      attempts integer not null default 0,
      misses integer not null default 0,
      last_seen_at timestamptz
    )
  `;
  await sql`
    create index if not exists verse_attempts_session_idx
      on verse_attempts (session_id, prompt_index)
  `;
  await sql`
    create index if not exists study_sessions_started_idx
      on study_sessions (started_at desc)
  `;

  logger.info("ensureSchema complete");
}
