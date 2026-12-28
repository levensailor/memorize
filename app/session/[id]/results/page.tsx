import { getSessionResults } from "@/lib/progress";

export const dynamic = "force-dynamic";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const results = await getSessionResults(id);
    const { session, misses } = results;

    return (
      <main className="stack">
        <section className="card">
          <p className="meta">{session.difficulty} session</p>
          <h1>
            {session.correctCount}/{session.totalCount}
          </h1>
          <p className="lede">
            {session.finished
              ? "Session complete. Missed songs will come back more often."
              : "This session is still in progress."}
          </p>
          <p>
            <a className="primary" href="/" style={{ display: "inline-block", textDecoration: "none" }}>
              Study again
            </a>
          </p>
        </section>
        <section className="card">
          <h2>Missed verses</h2>
          {misses.length === 0 ? <p className="lede">No misses. Strong set.</p> : null}
          <ul className="list">
            {misses.map((miss, index) => (
              <li key={`${miss.songTitle}-${index}`}>
                <span>
                  {miss.songTitle}: {miss.expected.join(" / ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    );
  } catch (error) {
    return (
      <p className="error">
        {error instanceof Error ? error.message : "Could not load results"}
      </p>
    );
  }
}
