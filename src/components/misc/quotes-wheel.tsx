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
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const rotationRef = useRef(0);
  const animationRef = useRef<Animation | null>(null);
  const timerRef = useRef<number | null>(null);
  const wheelBackground = createWheelGradient(quotes.length);

  useEffect(
    () => () => {
      animationRef.current?.cancel();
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
      rotationRef.current,
    );
    setSelectedQuote(null);
    setIsSpinning(true);
    setAnnouncement("The quote wheel is turning.");

    const finishSpin = () => {
      if (wheelRef.current) {
        wheelRef.current.style.transform = `rotate(${targetRotation}deg)`;
      }
      rotationRef.current = targetRotation;
      animationRef.current?.cancel();
      animationRef.current = null;
      timerRef.current = null;
      setSelectedQuote(quote);
      setIsSpinning(false);
      setAnnouncement(`Quote selected: ${quote.text}`);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishSpin();
      return;
    }

    const animation = wheelRef.current?.animate(
      [
        { transform: `rotate(${rotationRef.current}deg)` },
        { transform: `rotate(${targetRotation}deg)` },
      ],
      {
        duration: 2_500,
        easing: "cubic-bezier(0.12, 0.78, 0.18, 1)",
        fill: "forwards",
      },
    );

    if (animation) {
      animationRef.current = animation;
      animation.onfinish = finishSpin;
    } else {
      timerRef.current = window.setTimeout(finishSpin, 1_800);
    }
  }

  return (
    <div className="quotes-draw-grid">
      <section className="quotes-instrument" aria-label="Random quote wheel">
        <div className="quotes-wheel-case">
          <div className="quotes-wheel-stage">
            <div
              ref={wheelRef}
              className="quotes-wheel"
              style={{ background: wheelBackground }}
              aria-hidden="true"
            />
            <span className="quotes-wheel-pointer" aria-hidden="true" />
            <button
              type="button"
              className="quotes-wheel-hub"
              data-testid="quotes-wheel-center"
              aria-label={isSpinning ? "Quote wheel is spinning" : "Spin the quote wheel"}
              aria-describedby="quotes-wheel-instruction"
              onClick={spin}
              disabled={isSpinning || quotes.length === 0}
            >
              <span>FIELD</span>
              <strong>{isSpinning ? "TURNING" : quotes.length > 0 ? "NOTES" : "EMPTY"}</strong>
              <i />
              <small>{isSpinning ? "WAIT" : quotes.length > 0 ? "TAP TO DRAW" : "NO ENTRIES"}</small>
            </button>
          </div>
        </div>

        <div className="quotes-wheel-readout">
          <div className="quotes-entry-count">
            <span>Entries in rotation</span>
            <strong>{quotes.length.toString().padStart(2, "0")}</strong>
          </div>
          <p id="quotes-wheel-instruction">
            Tap the center of the dial to draw one saved quote.
          </p>
        </div>
        <p className="quotes-wheel-caption">Each saved row gets one equal slice. A draw never removes it.</p>
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </p>
      </section>

      <section className="quotes-reader">
        <div className="quotes-reader-head">
          <span>{selectedQuote ? "THE DRAW" : "SOUNDING CHAMBER"}</span>
          <span>{selectedQuote ? "Selected line" : "Quotes / archive"}</span>
        </div>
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
            <p>One line, brought into focus.</p>
            <span>Use the dial to draw from the saved collection.</span>
          </div>
        ) : (
          <div className="quotes-reader-empty">
            <p>No quote rows are ready to draw.</p>
            <span>Add quote text to the source sheet, then refresh this page.</span>
          </div>
        )}
        <div className="quotes-reader-foot">
          <span>PERSONAL COLLECTION</span>
          <span aria-hidden="true">✳</span>
        </div>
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
