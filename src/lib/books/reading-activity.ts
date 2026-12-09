import type { BookRecord } from "./types";

export type ReadingMonth = {
  month: number;
  booksCompleted: number;
  estimatedPages: number;
  booksWithPageCounts: number;
};

export type ReadingPeriod = {
  year: number | null;
  booksCompleted: number;
  estimatedPages: number;
  booksWithPageCounts: number;
  mostActiveMonths: number[];
  months: ReadingMonth[];
};

export type ReadingActivity = {
  years: number[];
  all: ReadingPeriod;
  byYear: Record<string, ReadingPeriod>;
  undatedReadCount: number;
};

const monthCount = 12;

function parseReadYearMonth(dateRead: string | null): { year: number; month: number } | null {
  const match = dateRead?.match(/^(\d{4})\/(\d{2})\/\d{2}$/);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= monthCount ? { year, month } : null;
}

function summarizePeriod(
  year: number | null,
  books: readonly BookRecord[],
): ReadingPeriod {
  const months = Array.from({ length: monthCount }, (_, index): ReadingMonth => ({
    month: index + 1,
    booksCompleted: 0,
    estimatedPages: 0,
    booksWithPageCounts: 0,
  }));
  let booksCompleted = 0;
  let estimatedPages = 0;
  let booksWithPageCounts = 0;

  for (const book of books) {
    const date = parseReadYearMonth(book.dateRead);
    if (!date || (year !== null && date.year !== year)) {
      continue;
    }

    booksCompleted += 1;
    const month = months[date.month - 1];
    month.booksCompleted += 1;
    if (book.pageCount !== null) {
      estimatedPages += book.pageCount;
      booksWithPageCounts += 1;
      month.estimatedPages += book.pageCount;
      month.booksWithPageCounts += 1;
    }
  }

  const maxMonthlyBooks = Math.max(...months.map((month) => month.booksCompleted), 0);
  const mostActiveMonths = maxMonthlyBooks === 0
    ? []
    : months
        .filter((month) => month.booksCompleted === maxMonthlyBooks)
        .map((month) => month.month);

  return {
    year,
    booksCompleted,
    estimatedPages,
    booksWithPageCounts,
    mostActiveMonths,
    months,
  };
}

export function buildReadingActivity(books: readonly BookRecord[]): ReadingActivity {
  const completedBooks = books.filter((book) => book.exclusiveShelf === "read");
  const datedYears = new Set<number>();
  let undatedReadCount = 0;

  for (const book of completedBooks) {
    const date = parseReadYearMonth(book.dateRead);
    if (date) {
      datedYears.add(date.year);
    } else {
      undatedReadCount += 1;
    }
  }

  const years = [...datedYears].sort((left, right) => right - left);
  const byYear = Object.fromEntries(
    years.map((year) => [String(year), summarizePeriod(year, completedBooks)]),
  );

  return {
    years,
    all: summarizePeriod(null, completedBooks),
    byYear,
    undatedReadCount,
  };
}
