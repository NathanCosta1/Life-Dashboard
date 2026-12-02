import Link from "next/link";
import { QuotesWheel } from "@/components/misc/quotes-wheel";
import { loadQuotesLibrary } from "@/lib/misc/quotes/data";

export default async function QuotesPage() {
  const library = await loadQuotesLibrary();

  return (
    <div className="quotes-page">
      <div className="quotes-shell">
        <Link href="/misc" className="quotes-back-link">
          <span aria-hidden="true">←</span> MISC
        </Link>

        <header className="quotes-header">
          <div>
            <p className="quotes-eyebrow"><span>Miscellaneous</span> / collection 07</p>
            <h1>Quote <em>Wheel</em></h1>
            <p className="quotes-intro">
              A rotating index of saved words, with the context kept beside them.
            </p>
          </div>
          <div className="quotes-header-seal" aria-label={`${library.quotes.length} quote entries`}>
            <span>ARCHIVE</span>
            <strong>{library.quotes.length.toString().padStart(2, "0")}</strong>
            <span>ENTRIES</span>
          </div>
        </header>

        <QuotesWheel quotes={library.quotes} issues={library.issues} />
      </div>
    </div>
  );
}
