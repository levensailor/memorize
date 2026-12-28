import { getProgress } from "@/lib/progress";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  try {
    const progress = await getProgress();

    return (
      <main className="stack">
        <section className="card">
          <h1>Progress</h1>
          <p className="lede">Finished sessions and the songs that still slip.</p>
        </section>
        <section className="card">
          <h2>Scores over time</h2>
          {progress.sessions.length === 0 ? (
            <p className="lede">Finish a 50-verse session to start the history.</p>
          ) : (
            <ul className="list">
              {progress.sessions.map((session) => (
                <li key={session.id}>
                  <span>
                    {new Date(session.startedAt).toLocaleString()} · {session.difficulty}
                  </span>
                  <strong>
                    {session.correctCount}/{session.totalCount}
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h2>Weakest songs</h2>
          {progress.weakestSongs.length === 0 ? (
            <p className="lede">No song history yet.</p>
          ) : (
            <ul className="list">
              {progress.weakestSongs.map((song) => (
                <li key={song.songId}>
                  <span>{song.title}</span>
                  <strong>
                    {Math.round((song.misses / song.attempts) * 100)}% missed
                  </strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    );
  } catch (error) {
    return (
      <p className="error">
        {error instanceof Error ? error.message : "Could not load progress"}
      </p>
    );
  }
}
