"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Trip = {
  id: string;
  title: string;
  dates: string | null;
  year: number | null;
  nights: number | null;
  place: string;
  notes: string[];
  total: number | null;
  perPersonTotal: number | null;
  costPerDay: number | null;
  breakdown: Array<{ label: string; amount: number }>;
  photoUrl: string | null;
};

export function TripsDashboard({ data }: { data: { trips: Trip[] } }) {
  const [selectedYear, setSelectedYear] = useState("All");
  const years = useMemo(
    () => [...new Set(data.trips.flatMap((trip) => trip.year === null ? [] : [trip.year]))].sort((a, b) => b - a),
    [data.trips],
  );
  const visibleTrips = selectedYear === "All"
    ? data.trips
    : data.trips.filter((trip) => String(trip.year) === selectedYear);
  const priced = visibleTrips.filter((trip) => trip.total !== null);
  const unpriced = visibleTrips.filter((trip) => trip.total === null);
  const totalSpend = priced.reduce((sum, trip) => sum + (trip.total ?? 0), 0);
  const recordedNights = visibleTrips.reduce((sum, trip) => sum + (trip.nights ?? 0), 0);
  const tripsWithoutDuration = visibleTrips.filter((trip) => trip.nights === null).length;
  const places = [...new Set(visibleTrips.map((trip) => trip.place))];

  return (
    <main className="trips-page">
      <Link href="/" className="trips-back"><span aria-hidden="true">←</span> Life Dashboard</Link>
      <header className="trips-hero">
        <div className="trips-hero-copy"><p>Travel journal / places and costs</p><h1>Trips</h1></div>
        <div className="trips-hero-seal"><strong>{visibleTrips.length}</strong><span>{selectedYear === "All" ? "Recorded trips" : `${selectedYear} trips`}</span></div>
      </header>
      <section className="trips-year-toggle" aria-label="Filter trips by year">
        <span>Year</span>
        <div>
          {["All", ...years.map(String)].map((year) => (
            <button type="button" key={year} aria-pressed={selectedYear === year} className={selectedYear === year ? "is-active" : ""} onClick={() => setSelectedYear(year)}>
              {year}
            </button>
          ))}
        </div>
      </section>
      {places.length > 0 && (
        <section className="trips-place-route" aria-label="Places visited">
          <p>Place index / documented stops</p>
          <div className="trips-place-pins">
            {places.map((place, index) => (
              <article className="trips-place-pin" key={place}><strong>{place}</strong><span>Pin {String(index + 1).padStart(2, "0")}</span></article>
            ))}
          </div>
        </section>
      )}
      <section className="trips-summary" aria-label="Trip totals">
        <article><span>Trips</span><strong>{visibleTrips.length}</strong></article>
        <article><span>Recorded nights</span><strong>{recordedNights}</strong><small>{tripsWithoutDuration} trips without duration</small></article>
        <article><span>Recorded spend</span><strong>{priced.length} trips</strong><small>${totalSpend.toLocaleString()}</small></article>
        <article><span>Spend not recorded</span><strong>{unpriced.length} trips</strong><small>No finance row</small></article>
      </section>
      <section className="trips-grid" aria-label={`${selectedYear} trip cards`}>
        {visibleTrips.map((trip) => (
          <article className="trips-card" key={trip.id}>
            <aside className="trips-card-aside"><span className="trips-card-year">{trip.year ?? "Undated"}</span><span className="trips-card-stamp">{trip.nights === null ? "Length not provided" : trip.nights === 0 ? "Day trip" : `${trip.nights} nights`}</span></aside>
            <div className="trips-card-body">
              <h3>{trip.title}</h3>
              <p className="trips-card-dates">{trip.dates ?? "Dates not provided"}</p>
              {trip.total !== null ? (
                <>
                  <div className="trips-cost"><strong>${trip.total.toLocaleString()}</strong><span>{trip.costPerDay === null ? "Cost per day not provided" : `$${trip.costPerDay.toFixed(2)} / day`}{trip.perPersonTotal !== null ? ` · $${trip.perPersonTotal.toLocaleString()} per person` : ""}</span></div>
                  {trip.breakdown.length > 0 && <div className="trips-breakdown">{trip.breakdown.map((expense) => <span key={expense.label}><i>{expense.label}</i><b>${expense.amount.toLocaleString()}</b></span>)}</div>}
                </>
              ) : (
                <p className="trips-no-cost"><strong>No recorded spend</strong><br />No matching Vacation Finances row</p>
              )}
              <div className="trips-card-actions">
                {trip.notes.length > 0 && <details><summary>Journal notes</summary><p>{trip.notes.join("\n\n")}</p></details>}
                {trip.photoUrl && <a href={trip.photoUrl} target="_blank" rel="noreferrer">Google Photos ↗</a>}
              </div>
            </div>
          </article>
        ))}
      </section>
      {visibleTrips.length === 0 && <p className="trips-no-cost">No trips loaded for this year.</p>}
      <footer className="trips-place-route"><p>Data as of Dec 1, 2026</p></footer>
    </main>
  );
}
