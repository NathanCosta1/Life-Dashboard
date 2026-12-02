"use client";

import Link from "next/link";

export default function QuotesError({ reset }: { reset: () => void }) {
  return (
    <div className="quotes-page">
      <section className="quotes-error" role="alert">
        <p>QUOTE ARCHIVE / ERROR</p>
        <h1>The collection could not be read.</h1>
        <div>
          <button type="button" onClick={reset}>Try again</button>
          <Link href="/misc">← MISC</Link>
        </div>
      </section>
    </div>
  );
}
