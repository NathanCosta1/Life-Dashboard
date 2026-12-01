import Link from "next/link";
import { loadMaddyLibrary } from "@/lib/maddy/data";

export default async function MaddyPage() {
  const data = await loadMaddyLibrary();
  const current = data.songs.find((song) => song.year === 2026) ?? data.songs[0];
  return (
    <main className="maddy-page">
      <Link href="/" className="maddy-back"><span aria-hidden="true">←</span> Life Dashboard</Link>
      <header className="maddy-hero">
        <div className="maddy-hero-copy"><p>Maddy / personal archive</p><h1>Maddy</h1></div>
        <div className="maddy-hero-mark"><span>M</span><small>Personal archive</small></div>
      </header>
      <section className="maddy-subpages">
        <Link href="/maddy/towel-animals" className="maddy-subpage maddy-subpage-towels"><span>01</span><div><p>Captioned archive</p><h2>Towel Animals</h2></div><strong aria-hidden="true">→</strong></Link>
        <Link href="/maddy/song-of-the-year" className="maddy-subpage maddy-subpage-song"><span>02</span><div><p>{current?.year ?? ""} pick</p><h2>Song of the Year</h2></div><strong aria-hidden="true">→</strong></Link>
      </section>
      <footer className="maddy-section-heading" style={{ marginTop: 28 }}><p>Data as of Dec 1, 2026</p></footer>
    </main>
  );
}
