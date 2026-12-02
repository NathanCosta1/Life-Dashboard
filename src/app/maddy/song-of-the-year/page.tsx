import Link from "next/link";
import { SongArtwork } from "@/components/maddy/song-artwork";
import { loadMaddyLibrary } from "@/lib/maddy/data";

export default async function SongOfYearPage() {
  const data = await loadMaddyLibrary();
  const current = data.songs.find((song) => song.year === 2026) ?? data.songs[0];
  return (
    <main className="maddy-page">
      <Link href="/maddy" className="maddy-back"><span aria-hidden="true">←</span> Maddy</Link>
      <header className="maddy-section-heading" style={{ marginTop: 18 }}><div><p>Annual pick</p><h2>Song of the Year</h2></div></header>
      {current && (
        <section className="maddy-song-feature">
          <SongArtwork line={current.line} year={current.year} variant="feature" />
          <div className="maddy-song-feature-copy">
            <span>{current.year} Song of the Year</span>
            <h2>{current.line}</h2>
          </div>
        </section>
      )}
      <section className="maddy-song-list">
        {data.songs.filter((song) => song !== current).sort((a, b) => b.year - a.year).map((song) => (
          <article key={`${song.year}-${song.sourceOrder}`}>
            <SongArtwork line={song.line} year={song.year} variant="list" />
            <div>
              <time>{song.year}</time>
              <strong>{song.line}</strong>
            </div>
          </article>
        ))}
      </section>
      <p className="maddy-song-art-note">
        Artwork is matched against the title and artist in each source line. Matching artwork URLs are cached for 30 days.
      </p>
    </main>
  );
}
