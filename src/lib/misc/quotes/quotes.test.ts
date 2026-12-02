import { describe, expect, it } from "vitest";
import { parseQuotesSheet } from "./parser";
import { chooseRandomQuoteIndex } from "./picker";

const headers = [["Quote", "Found Where", "Explanation", "Notes"]];

describe("parseQuotesSheet", () => {
  it("preserves quote text and its source context", () => {
    const library = parseQuotesSheet(
      [
        ...headers,
        [
          "A saved line.\nSecond line.",
          "A book",
          "Why it stood out.",
          "Keep this note as written.",
        ],
      ],
      "Sheet1",
    );

    expect(library.quotes).toEqual([{
      id: "quote-2",
      text: "A saved line.\nSecond line.",
      foundWhere: "A book",
      explanation: "Why it stood out.",
      notes: "Keep this note as written.",
      sourceRowNumber: 2,
    }]);
    expect(library.issues).toEqual([]);
  });

  it("skips rows without quote text and keeps duplicate source rows distinct", () => {
    const library = parseQuotesSheet(
      [
        ...headers,
        ["Repeated line", "", "", ""],
        ["", "A source without quote text", "", ""],
        ["Repeated line", "", "", ""],
      ],
      "Sheet1",
    );

    expect(library.quotes.map((quote) => quote.id)).toEqual(["quote-2", "quote-4"]);
    expect(library.issues).toEqual([{
      tab: "Sheet1",
      rowNumber: 3,
      field: "Quote",
      message: "Row has no quote text and was skipped.",
    }]);
  });

  it("reports missing headers and does not invent an empty collection shape", () => {
    const library = parseQuotesSheet([["Attribution", "Notes"], ["A quote", "Context"]], "Sheet1");

    expect(library.quotes).toEqual([]);
    expect(library.issues[0]).toMatchObject({
      rowNumber: 1,
      field: "Quote",
      message: 'Missing required "Quote" header.',
    });
  });
});

describe("chooseRandomQuoteIndex", () => {
  it("selects evenly addressable entries and returns null for an empty source", () => {
    expect(chooseRandomQuoteIndex(4, 0)).toBe(0);
    expect(chooseRandomQuoteIndex(4, 0.74)).toBe(2);
    expect(chooseRandomQuoteIndex(4, 0.999)).toBe(3);
    expect(chooseRandomQuoteIndex(0, 0.5)).toBeNull();
  });

  it("rejects invalid counts and random values", () => {
    expect(() => chooseRandomQuoteIndex(-1, 0.5)).toThrow(RangeError);
    expect(() => chooseRandomQuoteIndex(2, 1)).toThrow(RangeError);
  });
});
