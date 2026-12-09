"use client";

import { useEffect, useRef, useState } from "react";
import {
  chooseRandomQuoteIndex,
  getQuoteWheelTargetRotation,
} from "@/lib/misc/quotes/picker";
import type { QuoteEntry, QuoteIssue } from "@/lib/misc/quotes/types";

const wheelColors = ["#d2ad68", "#477478", "#29445c", "#a85d43"];

function createWheelGradient(count: number): string {
  if (count === 0) return "conic-gradient(#24364a 0deg 360deg)";

  const slice = 360 / count;
  const gap = Math.min(1.15, slice * 0.18);
  const segments = Array.from({ length: count }, (_, index) => {
    const start = index * slice;
    const end = (index + 1) * slice;
    const colorEnd = Math.max(start, end - gap);
    return `${wheelColors[index % wheelColors.length]} ${start}deg ${colorEnd}deg, #102033 ${colorEnd}deg ${end}deg`;
  });

  return `conic-gradient(from 0deg, ${segments.join(", ")})`;
}

export function QuotesWheel({
  quotes,
  issues,
}: {
  quotes: readonly QuoteEntry[];
  issues: readonly QuoteIssue[];
}) {
  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<QuoteEntry | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [wheelRotation, setWheelRotation] = useState(0);
  const [spinDuration, setSpinDuration] = useState(2_500);
  const timerRef = useRef<number | null>(null);
  const wheelBackground = createWheelGradient(quotes.length);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  function spin() {
    if (isSpinning || quotes.length === 0) return;

    const index = chooseRandomQuoteIndex(quotes.length);
    if (index === null) return;

    const quote = quotes[index];
    if (!quote) return;

    const targetRotation = getQuoteWheelTargetRotation(
      index,
      quotes.length,
      wheelRotation,
      prefersReducedMotion ? 1 : 5,
    );
    const duration = prefersReducedMotion ? 900 : 2_500;
    setSelectedQuote(null);
    setIsSpinning(true);
    setWheelRotation(targetRotation);
    setSpinDuration(duration);
    setAnnouncement("The quote wheel is turning.");

    const finishSpin = () => {
      timerRef.current = null;
      setSelectedQuote(quote);
      setIsSpinning(false);
      setAnnouncement(`Quote selected: ${quote.text}`);
    };

    timerRef.current = window.setTimeout(finishSpin, duration);
  }

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

  return (
    <div className="quotes-draw-grid">
      <section className="quotes-instrument" aria-label="Random quote wheel">
        <div className="quotes-wheel-case">
          <div className="quotes-wheel-stage">
            <div
              className="quotes-wheel"
              style={{
                background: wheelBackground,
                transform: `rotate(${wheelRotation}deg)`,
                transitionDuration: `${spinDuration}ms`,
              }}
              aria-hidden="true"
            />
            <span className="quotes-wheel-pointer" aria-hidden="true" />
            <button
              type="button"
              className="quotes-wheel-hub"
              data-testid="quotes-wheel-center"
              aria-label={isSpinning ? "Quote wheel is spinning" : "Spin the quote wheel"}
              onClick={spin}
              disabled={isSpinning || quotes.length === 0}
            >
              <strong>SPIN</strong>
            </button>
          </div>
        </div>

        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
      </section>

      <section className="quotes-reader">
        {selectedQuote ? (
          <div className="quotes-reader-content">
            <span className="quotes-open-mark" aria-hidden="true">“</span>
            <blockquote>{selectedQuote.text}</blockquote>
            {selectedQuote.foundWhere && (
              <div className="quotes-source-field">
                <span>Found where</span>
                <p>{selectedQuote.foundWhere}</p>
              </div>
            )}
            {selectedQuote.explanation && (
              <div className="quotes-source-field">
                <span>Explanation</span>
                <p>{selectedQuote.explanation}</p>
              </div>
            )}
            {selectedQuote.notes && (
              <div className="quotes-source-field">
                <span>Notes</span>
                <p>{selectedQuote.notes}</p>
              </div>
            )}
          </div>
        ) : quotes.length > 0 ? (
          <div className="quotes-reader-empty">
            <div className="quotes-reader-orbit" aria-hidden="true">
              <span>{quotes.length.toString().padStart(2, "0")}</span>
              <i />
            </div>
          </div>
        ) : (
          <div className="quotes-reader-empty">
            <p className="quotes-reader-empty-message">No quotes yet.</p>
          </div>
        )}
      </section>

      {issues.length > 0 && (
        <aside className="quotes-source-issues" aria-label="Quote source notes">
          <strong>Source notes</strong>
          <ul>
            {issues.map((issue) => (
              <li key={`${issue.tab}-${issue.rowNumber}-${issue.field}`}>
                Row {issue.rowNumber}: {issue.message}
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
