"use client";

import { useMemo, useState } from "react";
import type { ReadingActivity, ReadingPeriod } from "@/lib/books/reading-activity";

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const monthAbbreviations = monthNames.map((month) => month.slice(0, 3));
const numberFormatter = new Intl.NumberFormat("en-US");
const compactNumberFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function ReadingReplay({ activity }: { activity: ReadingActivity }) {
  const [year, setYear] = useState("all");
  const [metric, setMetric] = useState<"books" | "pages">("books");
  const period = useMemo<ReadingPeriod>(
    () => year === "all" ? activity.all : activity.byYear[year] ?? activity.all,
    [activity, year],
  );
  const monthlyValues = period.months.map((month) =>
    metric === "books" ? month.booksCompleted : month.estimatedPages,
  );
  const maximum = Math.max(...monthlyValues, 1);
  const chartMaximum = Math.max(...monthlyValues);
  const mostActiveMonthNames = period.mostActiveMonths.map((month) => monthNames[month - 1]);
  const mostActiveBookCount = period.mostActiveMonths.length > 0
    ? period.months[period.mostActiveMonths[0] - 1]?.booksCompleted ?? 0
    : 0;

  return (
    <section className="books-replay" aria-labelledby="books-replay-title">
      <header className="books-replay-header">
        <div>
          <p className="books-kicker">Goodreads export / reading history</p>
          <h2 id="books-replay-title">Reading replay</h2>
        </div>
        <label className="books-replay-period">
          <span>Reading period</span>
          <select value={year} onChange={(event) => setYear(event.target.value)}>
            <option value="all">All dated years</option>
            {activity.years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
      </header>

      <dl className="books-replay-summary">
        <div>
          <dt>Books completed</dt>
          <dd>{numberFormatter.format(period.booksCompleted)}</dd>
        </div>
        <div>
          <dt>Estimated pages</dt>
          <dd>{numberFormatter.format(period.estimatedPages)}</dd>
        </div>
        <div>
          <dt>Most active month{mostActiveMonthNames.length === 1 ? "" : "s"}</dt>
          <dd>
            {mostActiveMonthNames.length > 0
              ? `${mostActiveMonthNames.map((month) => month.slice(0, 3)).join(" / ")} · ${numberFormatter.format(mostActiveBookCount)} books`
              : "No dated reads"}
          </dd>
        </div>
      </dl>

      <div className="books-replay-chart-wrap">
        <div className="books-replay-chart-heading">
          <div>
            <p className="books-kicker">Completions by month</p>
            <h3>{metric === "books" ? "Books finished" : "Estimated edition pages"}</h3>
          </div>
          <div className="books-replay-metric" role="group" aria-label="Monthly chart metric">
            <button
              type="button"
              aria-pressed={metric === "books"}
              onClick={() => setMetric("books")}
            >
              Books
            </button>
            <button
              type="button"
              aria-pressed={metric === "pages"}
              onClick={() => setMetric("pages")}
            >
              Pages
            </button>
          </div>
        </div>

        {period.booksCompleted > 0 ? (
          <ol className="books-replay-chart" aria-label={`${metric === "books" ? "Books completed" : "Estimated pages"} by month`}>
            {period.months.map((month, index) => {
              const value = monthlyValues[index];
              const isMaximum = chartMaximum > 0 && value === chartMaximum;
              const monthName = monthNames[index];
              const barHeight = value === 0 ? 0 : Math.max(3, (value / maximum) * 100);
              const bookWord = month.booksCompleted === 1 ? "book" : "books";
              return (
                <li
                  key={month.month}
                  className={isMaximum ? "is-maximum" : ""}
                  aria-label={`${monthName}: ${month.booksCompleted} ${bookWord}, estimated ${numberFormatter.format(month.estimatedPages)} pages`}
                  title={`${monthName}: ${month.booksCompleted} ${bookWord} · ${numberFormatter.format(month.estimatedPages)} estimated pages`}
                >
                  <div className="books-replay-bar-track" aria-hidden="true">
                    <i style={{ height: `${barHeight}%` }} />
                  </div>
                  <strong>{metric === "books" ? numberFormatter.format(value) : compactNumberFormatter.format(value)}</strong>
                  <span>{monthAbbreviations[index]}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="books-replay-empty">No valid Date Read entries for this period.</p>
        )}
      </div>

      <p className="books-replay-note">
        Page estimate sums Goodreads&apos; listed edition lengths once per dated book record.
        Missing page counts and undated records are excluded; the export does not date earlier rereads.
      </p>
      <p className="books-replay-coverage">
        Page counts recorded for {numberFormatter.format(period.booksWithPageCounts)} of{" "}
        {numberFormatter.format(period.booksCompleted)} dated books.
        {year === "all" && activity.undatedReadCount > 0 &&
          ` ${numberFormatter.format(activity.undatedReadCount)} read records have no valid date.`}
      </p>
    </section>
  );
}
