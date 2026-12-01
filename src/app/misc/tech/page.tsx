import Link from "next/link";
import { loadTechLibrary } from "@/lib/tech/data";

export const dynamic = "force-dynamic";

export default async function TechPage() {
  const data = await loadTechLibrary();
  const categories = [...new Set(data.owned.map((item) => item.category))].sort();
  return (
    <main className="tech-page">
      <Link href="/misc" className="tech-back">← MISC</Link>
      <header className="tech-header"><div><p>Electronics inventory</p><h1>Tech</h1></div><div className="tech-device"><span /><strong>{data.owned.length}</strong><small>devices</small></div></header>
      <section className="tech-stats"><article><span>Owned items</span><strong>{data.owned.length}</strong></article><article><span>Total spent{data.approximate ? " / approximate" : ""}</span><strong>${data.totalSpent.toLocaleString()}</strong></article><article><span>Wishlist</span><strong>{data.wanted.length}</strong></article></section>
      {categories.map((category) => <section className="tech-category" key={category}><header><p>{category}</p><span>{data.owned.filter((item) => item.category === category).length} items</span></header><div>{data.owned.filter((item) => item.category === category).map((item) => <article className="tech-card" key={item.name}><div className="tech-card-screen"><span>{item.category.slice(0,2).toUpperCase()}</span></div><div><h2>{item.name}</h2><p>{item.got ? `Got: ${item.got}` : "Date not provided"}</p>{item.price !== null && <strong>{item.priceApproximate ? "~" : ""}${item.price.toLocaleString()}</strong>}<details><summary>Specs</summary><p>{item.specs ?? "No specs provided"}</p></details>{item.notes && <p className="tech-notes">{item.notes}</p>}</div></article>)}</div></section>)}
      {data.wanted.length > 0 && <section className="tech-wishlist"><header><p>Wanted</p><span>Excluded from totals</span></header><div>{data.wanted.map((item) => <article key={item.name}><span>{item.category}</span><h2>{item.name}</h2>{item.notes && <p>{item.notes}</p>}</article>)}</div></section>}
      <footer className="tech-footer">Data as of Dec 1, 2026</footer>
    </main>
  );
}
