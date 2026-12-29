"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DIFFICULTIES, type Difficulty } from "@/lib/config";

const LEVEL_COPY: Record<Difficulty, string> = {
  easy: "About a quarter of the words are missing.",
  medium: "About half the words are missing.",
  hard: "Most of the words are missing.",
};

export function HomeClient() {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ difficulty }),
      });
      const payload = (await response.json()) as { id?: string; error?: string };

      if (!response.ok || !payload.id) {
        throw new Error(payload.error || "Could not start a session");
      }

      router.push(`/session/${payload.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start a session");
      setBusy(false);
    }
  }

  return (
    <section className="card stack">
      <div>
        <h1>Fill in the verse</h1>
        <p className="lede">
          Fifty random verses from the current study set. The song title is the
          only clue. Type the missing words in order. Capital letters and
          punctuation do not count.
        </p>
      </div>
      <div className="levels">
        {DIFFICULTIES.map((level) => (
          <button
            key={level}
            className="level"
            type="button"
            aria-pressed={difficulty === level}
            onClick={() => setDifficulty(level)}
          >
            <strong>{level[0].toUpperCase() + level.slice(1)}</strong>
            <span>{LEVEL_COPY[level]}</span>
          </button>
        ))}
      </div>
      <button className="primary" type="button" onClick={start} disabled={busy}>
        {busy ? "Building session..." : "Start 50-verse session"}
      </button>
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
