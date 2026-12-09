import { describe, expect, it } from "vitest";
import { buildReadingActivity } from "./reading-activity";
import type { BookRecord } from "./types";

function book(
  id: string,
  dateRead: string | null,
  pageCount: number | null,
  readCount = 1,
  exclusiveShelf: BookRecord["exclusiveShelf"] = "read",
): BookRecord {
  return {
    id,
    sourceBookId: id,
    title: `Book ${id}`,
    author: "Author",
    additionalAuthors: [],
    isbn: null,
    isbn13: null,
    rating: null,
    publisher: null,
    binding: null,
    pageCount,
    publicationYear: null,
    originalPublicationYear: null,
    dateRead,
    dateAdded: null,
    bookshelves: [],
    bookshelfPositions: [],
    exclusiveShelf,
    review: null,
    readCount,
    sourceRow: 2,
  };
}

describe("buildReadingActivity", () => {
  it("counts dated completions by month and estimates pages from recorded edition lengths", () => {
    const activity = buildReadingActivity([
      book("a", "2024/01/12", 240),
      book("b", "2024/01/29", 310),
      book("c", "2024/03/04", null),
      book("d", "2025/03/08", 180),
      book("e", null, 400),
      book("to-read", "2024/01/12", 200, 1, "to-read"),
    ]);

    expect(activity.years).toEqual([2025, 2024]);
    expect(activity.all.booksCompleted).toBe(4);
    expect(activity.all.estimatedPages).toBe(730);
    expect(activity.all.booksWithPageCounts).toBe(3);
    expect(activity.all.mostActiveMonths).toEqual([1, 3]);
    expect(activity.all.months[0]).toMatchObject({
      month: 1,
      booksCompleted: 2,
      estimatedPages: 550,
      booksWithPageCounts: 2,
    });
    expect(activity.byYear["2024"].booksCompleted).toBe(3);
    expect(activity.byYear["2024"].estimatedPages).toBe(550);
    expect(activity.undatedReadCount).toBe(1);
  });

  it("counts each dated record once rather than multiplying by Goodreads read count", () => {
    const activity = buildReadingActivity([
      book("repeat", "2026/06/15", 280, 3),
    ]);

    expect(activity.all.booksCompleted).toBe(1);
    expect(activity.all.estimatedPages).toBe(280);
    expect(activity.byYear["2026"].months[5]).toMatchObject({
      booksCompleted: 1,
      estimatedPages: 280,
    });
  });

  it("ignores malformed dates and has no most-active month without dated completions", () => {
    const activity = buildReadingActivity([
      book("bad-month", "2024/13/01", 200),
      book("empty", null, 300),
    ]);

    expect(activity.years).toEqual([]);
    expect(activity.all.booksCompleted).toBe(0);
    expect(activity.all.estimatedPages).toBe(0);
    expect(activity.all.mostActiveMonths).toEqual([]);
    expect(activity.undatedReadCount).toBe(2);
  });
});
