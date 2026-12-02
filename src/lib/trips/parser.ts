import type { VacationTrip } from "@/lib/finance/types";

export type TripDocumentBlock = { style: string | null; text: string };
export type TripRecord = {
  id: string;
  title: string;
  dates: string | null;
  startDate: string | null;
  endDate: string | null;
  year: number | null;
  durationDays: number | null;
  place: string;
  notes: string[];
  total: number | null;
  perPersonTotal: number | null;
  costPerDay: number | null;
  breakdown: Array<{ label: string; amount: number }>;
  photoUrl: string | null;
};

const dateRangePattern = /(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*-\s*(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/;

function parseYear(value: string | undefined, fallback: number | null) {
  if (!value) return fallback;
  const year = Number(value);
  return year < 100 ? 2000 + year : year;
}

function parseDate(monthText: string, dayText: string, year: number | null) {
  if (year === null) return null;
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

function formatDate(value: Date | null) {
  return value?.toISOString().slice(0, 10) ?? null;
}

function explicitDurationDays(value: string) {
  const match = value.match(/\b(\d+)\s*(days?|nights?)\b/i);
  if (!match) return null;
  const amount = Number(match[1]);
  return /night/i.test(match[2]) ? amount + 1 : amount;
}

function normalizeTripName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .replace(/\bwva\b/g, "west virginia")
    .replace(/\bmount\b/g, "mt")
    .replace(/\bhiking\b/g, "hike")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function matchFinance(
  title: string,
  dates: { startDate: string | null; endDate: string | null },
  finances: readonly VacationTrip[],
) {
  const byDates = finances.filter((finance) =>
    dates.startDate !== null &&
    dates.endDate !== null &&
    finance.startDate === dates.startDate &&
    finance.endDate === dates.endDate,
  );
  if (byDates.length === 1) return byDates[0];

  const normalizedTitle = normalizeTripName(title);
  const byName = finances.filter((finance) => {
    const normalizedName = normalizeTripName(finance.name);
    return normalizedName && (normalizedTitle.includes(normalizedName) || normalizedName.includes(normalizedTitle));
  });
  return byName.length === 1 ? byName[0] : null;
}

export function parseTripsDocument(
  title: string | null,
  blocks: readonly TripDocumentBlock[],
  finances: readonly VacationTrip[],
) {
  const trips: TripRecord[] = [];
  let sectionYear: number | null = null;
  let tripTitle: string | null = null;
  let dates: string | null = null;
  let notes: string[] = [];
  let photoUrl: string | null = null;

  const finish = () => {
    if (!tripTitle) return;
    const dateMatch = dates?.match(dateRangePattern) ?? null;
    const startYear = dateMatch ? parseYear(dateMatch[3], sectionYear) : sectionYear;
    let endYear = dateMatch ? parseYear(dateMatch[6], startYear) : startYear;
    if (dateMatch && !dateMatch[6] && startYear !== null && Number(dateMatch[4]) < Number(dateMatch[1])) {
      endYear = startYear + 1;
    }
    const start = dateMatch ? parseDate(dateMatch[1], dateMatch[2], startYear) : null;
    const end = dateMatch ? parseDate(dateMatch[4], dateMatch[5], endYear) : null;
    const startDate = formatDate(start);
    const endDate = formatDate(end);
    const finance = matchFinance(tripTitle, { startDate, endDate }, finances);
    const dateDuration = start && end ? Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1 : null;
    const durationDays = dateDuration ?? explicitDurationDays(`${dates ?? ""} ${tripTitle}`);
    const total = finance?.total ?? null;

    trips.push({
      id: `trip-${trips.length}-${tripTitle}`,
      title: tripTitle,
      dates,
      startDate,
      endDate,
      year: start?.getUTCFullYear() ?? sectionYear,
      durationDays,
      place: tripTitle,
      notes,
      total,
      perPersonTotal: finance?.perPersonTotal ?? null,
      costPerDay: total !== null && durationDays !== null ? total / durationDays : null,
      breakdown: finance?.expenses.map((expense) => ({ label: expense.label, amount: expense.amount })) ?? [],
      photoUrl,
    });
  };

  for (const block of blocks) {
    const text = block.text.trim();
    if (block.style === "HEADING_1" && /^\d{4}$/.test(text)) {
      finish();
      sectionYear = Number(text);
      tripTitle = null;
      dates = null;
      notes = [];
      photoUrl = null;
    } else if (block.style === "HEADING_2") {
      finish();
      tripTitle = text;
      dates = null;
      notes = [];
      photoUrl = null;
    } else if (tripTitle && /^Dates?:/i.test(text)) {
      dates = text.replace(/^Dates?:\s*/i, "");
    } else if (tripTitle) {
      const photo = text.match(/https?:\/\/photos\.app\.goo\.gl\/[^\s]+/i)?.[0];
      if (photo) photoUrl = photo;
      notes.push(text);
    }
  }
  finish();

  trips.sort((a, b) => {
    const dateA = a.startDate ?? (a.year === null ? "" : `${a.year}-01-01`);
    const dateB = b.startDate ?? (b.year === null ? "" : `${b.year}-01-01`);
    return dateB.localeCompare(dateA);
  });
  return { title, trips };
}
