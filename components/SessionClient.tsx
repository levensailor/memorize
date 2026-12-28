"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { AnswerResult, SessionState } from "@/lib/types";

export function SessionClient({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [session, setSession] = useState<SessionState | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const response = await fetch(`/api/sessions/${sessionId}`);
      const payload = (await response.json()) as SessionState & { error?: string };
      if (cancelled) {
        return;
      }
      if (!response.ok) {
        setError(payload.error || "Could not load this session");
        return;
      }
      if (payload.finished) {
        router.replace(`/session/${sessionId}/results`);
        return;
      }
      setSession(payload);
      setAnswers(Array.from({ length: payload.prompt?.blankCount ?? 0 }, () => ""));
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [router, sessionId]);

  const prompt = session?.prompt ?? null;
  const blankLabels = useMemo(
    () => Array.from({ length: prompt?.blankCount ?? 0 }, (_, index) => index),
    [prompt],
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!prompt || busy) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const payload = (await response.json()) as AnswerResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Could not score this verse");
      }
      setResult(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not score this verse");
    } finally {
      setBusy(false);
    }
  }

  function goNext() {
    if (!result || !session) {
      return;
    }

    if (result.finished) {
      router.push(`/session/${sessionId}/results`);
      return;
    }

    setSession({
      ...session,
      currentIndex: result.nextIndex,
      correctCount: result.correctCount,
      prompt: result.prompt,
      finished: result.finished,
    });
    setAnswers(Array.from({ length: result.prompt?.blankCount ?? 0 }, () => ""));
    setResult(null);
  }

  if (error && !session) {
    return <p className="error">{error}</p>;
  }

  if (!session || !prompt) {
    return <p className="lede">Loading verse...</p>;
  }

  return (
    <section className="card">
      <p className="meta">
        Verse {prompt.index + 1} of {session.total} · {session.difficulty}
      </p>
      <h1 className="song-title">{prompt.songTitle}</h1>
      <div className="verse">
        {prompt.lines.map((line, lineIndex) => (
          <div key={lineIndex}>
            {line.tokens.map((token, tokenIndex) => (
              <span key={`${lineIndex}-${tokenIndex}`}>
                {token.blank ? (
                  <span className="blank">{result ? result.expected[token.blankIndex ?? 0] : "____"}</span>
                ) : (
                  token.text
                )}{" "}
              </span>
            ))}
          </div>
        ))}
      </div>
      {!result ? (
        <form className="answers" onSubmit={onSubmit}>
          {blankLabels.map((blankIndex) => (
            <label key={blankIndex}>
              Missing word {blankIndex + 1}
              <input
                value={answers[blankIndex] ?? ""}
                onChange={(event) => {
                  const next = [...answers];
                  next[blankIndex] = event.target.value;
                  setAnswers(next);
                }}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
            </label>
          ))}
          <button className="primary" type="submit" disabled={busy}>
            {busy ? "Checking..." : "Check verse"}
          </button>
        </form>
      ) : (
        <div>
          <div className={`feedback ${result.correct ? "good" : "bad"}`}>
            {result.correct
              ? "Correct."
              : `Not quite. Missing words: ${result.expected.join(" / ")}`}
          </div>
          <p>
            <button className="primary" type="button" onClick={goNext}>
              {result.finished ? "See score" : "Next verse"}
            </button>
          </p>
        </div>
      )}
      {error ? <p className="error">{error}</p> : null}
    </section>
  );
}
