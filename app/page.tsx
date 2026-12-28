import { HomeClient } from "@/components/HomeClient";
import { getProgress } from "@/lib/progress";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let recent = null;
  let weakest = null;
  let loadError: string | null = null;

  try {
    const progress = await getProgress();
    recent = progress.sessions.slice(0, 5);
    weakest = progress.weakestSongs;
  } catch (error) {
    loadError = error instanceof Error ? error.message : "Progress is unavailable";
  }

  return (
    <main className="stack">
      <HomeClient />
      <section className="card">
        <h2>Recent scores</h2>
        {loadError ? <p className="error">{loadError}</p> : null}
        {recent && recent.length === 0 ? <p className="lede">No finished sessions yet.</p> : null}
        {recent && recent.length > 0 ? (
          <ul className="list">
            {recent.map((session) => (
              <li key={session.id}>
                <span>
                  {session.difficulty} · {new Date(session.startedAt).toLocaleString()}
                </span>
                <strong>
                  {session.correctCount}/{session.totalCount}
                </strong>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      <section className="card">
        <h2>Songs that need more reps</h2>
        {weakest && weakest.length === 0 ? (
          <p className="lede">Missed songs will show up here after a session.</p>
        ) : null}
        {weakest && weakest.length > 0 ? (
          <ul className="list">
            {weakest.map((song) => (
              <li key={song.songId}>
                <span>{song.title}</span>
                <strong>
                  {song.misses}/{song.attempts} missed
                </strong>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
