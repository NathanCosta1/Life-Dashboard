import Link from "next/link";
import { loadTvLibrary } from "@/lib/tv/data";

export const dynamic = "force-dynamic";

export default async function TvPage() {
  const data = await loadTvLibrary();
  const shelves = [
    ["Watched", data.watched],
    ["To Watch", data.toWatch],
    ["Favorites", data.favorites],
    ["Nostalgia Shows", data.nostalgia],
  ] as const;
  return (
    <main className="tv-page">
      <Link href="/misc" className="tv-back">← MISC</Link>
      <header className="tv-header"><div><p>Watch archive / two-person viewing</p><h1>TV Shows</h1></div><div className="tv-screen"><span /><strong>{data.shows.length}</strong><small>shows</small></div></header>
      <section className="tv-shelf-header">
        {[
          ["Watched", data.watched.length],
          ["To Watch", data.toWatch.length],
          ["Favorites", data.favorites.length],
          ["Nostalgia", data.nostalgia.length],
        ].map(([label, count]) => (
          <article key={String(label)}>
            <span>{label}</span>
            <strong>{count}</strong>
          </article>
        ))}
      </section>
      {shelves.map(([label, shows]) => (
        <section key={label} className="tv-shelf">
          <header><p>{label}</p><span>{shows.length} titles</span></header>
          <div>
            {shows.map((show) => (
              <article key={`${show.name}-${show.sourceRow}`}>
                <div><strong>{show.name}</strong>{show.favorite && <span className="tv-favorite">Favorite</span>}</div>
                <div className="tv-badges">
                  {show.withMaddy === true && <span>With Maddy</span>}
                  {show.service && <span>{show.service}</span>}
                </div>
                {show.notes && <p>{show.notes}</p>}
              </article>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
