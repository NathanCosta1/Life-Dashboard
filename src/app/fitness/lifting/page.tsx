import Link from "next/link";

export default function LiftingPage() {
  return (
    <main className="min-h-screen px-6 py-8 sm:px-10 lg:px-12">
      <Link href="/fitness" className="text-sm text-muted-foreground">← Fitness</Link>
      <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Mon / Wed / Fri full body</p><h1 className="mt-2 text-4xl font-semibold">Lifting</h1></div>
        <p className="text-xs text-muted-foreground">Data as of Dec 1, 2026</p>
      </header>
      <section className="mt-8 grid gap-3 sm:grid-cols-3">
        {[["Squat", "365 lb"], ["Bench", "223 lb"], ["Deadlift", "410 lb"]].map(([lift, weight]) => (
          <article key={lift} className="rounded-xl border p-5"><span className="text-sm text-muted-foreground">{lift}</span><strong className="mt-2 block text-4xl">{weight}</strong><small className="mt-2 block text-xs text-muted-foreground">PR, 2022–23</small></article>
        ))}
      </section>
      <section className="mt-8 rounded-xl border p-5">
        <h2 className="text-xl font-semibold">Current Routine</h2>
        <p className="mt-2 text-sm text-muted-foreground">Full-body lifting Monday, Wednesday, and Friday since Aug 2026. The session log is maintained in the lifting source and will display when entries are normalized.</p>
      </section>
      <section className="mt-8 rounded-xl border p-5">
        <h2 className="text-xl font-semibold">Max-Test Tracker</h2>
        <p className="mt-3 text-sm text-muted-foreground">No test attempt is recorded. Planned attempts and results will appear here without substituting a lift result.</p>
      </section>
    </main>
  );
}
