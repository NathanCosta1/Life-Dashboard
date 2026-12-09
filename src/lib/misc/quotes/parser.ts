import type { QuoteEntry, QuoteIssue, QuotesLibrary } from "./types";

const expectedHeaders = ["Quote", "Found Where", "Explanation", "Notes"] as const;

function normalizeHeader(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function normalizeText(value: string | undefined): string | null {
  const text = (value ?? "").replace(/\r\n?/g, "\n").trim();
  return text || null;
}

function isBlankRow(row: readonly string[]): boolean {
  return row.every((cell) => !String(cell ?? "").trim());
}

export function parseQuotesSheet(
  rows: readonly (readonly string[])[],
  tab: string,
): QuotesLibrary {
  const issues: QuoteIssue[] = [];
  const headerIndex = rows.slice(0, 10).findIndex((row) =>
    row.map((cell) => normalizeHeader(String(cell ?? ""))).includes("quote"),
  );

  if (headerIndex === -1) {
    return {
      quotes: [],
      issues: [{
        tab,
        rowNumber: 1,
        field: "Quote",
        message: 'Missing required "Quote" header.',
      }],
    };
  }

  const headers = rows[headerIndex].map((cell) =>
    normalizeHeader(String(cell ?? "")),
  );
  const columns = expectedHeaders.map((header) =>
    headers.indexOf(normalizeHeader(header)),
  );

  for (const [index, header] of expectedHeaders.entries()) {
    if (columns[index] === -1) {
      issues.push({
        tab,
        rowNumber: headerIndex + 1,
        field: header,
        message: `Missing expected header "${header}".`,
      });
    }
  }

  const [quoteColumn, foundWhereColumn, explanationColumn, notesColumn] = columns;
  const quotes: QuoteEntry[] = [];

  for (let index = headerIndex + 1; index < rows.length; index += 1) {
    const row = rows[index] ?? [];
    if (isBlankRow(row)) continue;

    const rowNumber = index + 1;
    const text = normalizeText(row[quoteColumn]);
    if (!text) {
      issues.push({
        tab,
        rowNumber,
        field: "Quote",
        message: "Row has no quote text and was skipped.",
      });
      continue;
    }

    quotes.push({
      id: `quote-${rowNumber}`,
      text,
      foundWhere: normalizeText(row[foundWhereColumn]),
      explanation: normalizeText(row[explanationColumn]),
      notes: normalizeText(row[notesColumn]),
      sourceRowNumber: rowNumber,
    });
  }

  return { quotes, issues };
}
