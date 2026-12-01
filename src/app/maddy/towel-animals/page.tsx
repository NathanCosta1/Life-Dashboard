import Link from "next/link";
import { loadMaddyLibrary } from "@/lib/maddy/data";

export default async function TowelAnimalsPage() {
  const data = await loadMaddyLibrary();
  return (
    <main className="maddy-page">
      <Link href="/maddy" className="maddy-back"><span aria-hidden="true">←</span> Maddy</Link>
      <header className="maddy-section-heading" style={{ marginTop: 18 }}><div><p>Document order</p><h2>Towel Animals</h2></div><p>{data.towelAnimals.length} entries</p></header>
      <section className="maddy-grid" aria-label="Towel animal entries">
        {data.towelAnimals.map((animal, index) => (
          <article className="maddy-towel-card" key={animal.id}>
            {animal.imageObjectId ? (
              // Google Docs inline images are served through a server-only proxy.
              <img className="maddy-towel-photo" src={`/api/maddy/towel/${encodeURIComponent(animal.imageObjectId)}`} alt={animal.caption} />
            ) : (
              <div className="maddy-towel-portrait" aria-label="Captioned towel animal entry"><span>{String(index + 1).padStart(2, "0")}</span></div>
            )}
            <h3>{animal.caption}</h3>
            {animal.date && <time>{animal.date}</time>}
          </article>
        ))}
      </section>
    </main>
  );
}
