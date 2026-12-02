import { normalizeLabel, parseCurrency } from "./parsers";
import type { ParseResult, RawSourceRow, VacationTrip } from "./types";

const dateRangePattern = /(\d{1,2}\/\d{1,2}\/\d{2,4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/;

function parseDatePart(value: string) {
  const [month, day, year] = value.split("/").map(Number);
  if (!month || !day || !year) return null;
  const fullYear = year < 100 ? 2000 + year : year;
  return new Date(Date.UTC(fullYear, month - 1, day));
}

function formatDate(date: Date | null) {
  return date ? date.toISOString().slice(0, 10) : null;
}

export function parseVacationTab(rows: readonly (readonly string[])[], tab: string): ParseResult<VacationTrip> {
  const rawRows: RawSourceRow[] = rows.flatMap((cells, index) =>
    cells.some((cell) => cell.trim())
      ? [{ cells: [...cells], location: { source: "vacationFinances", tab, rowNumber: index + 1 } }]
      : [],
  );
  const titleCell = rows.flatMap((row) => row).find((cell) => dateRangePattern.test(cell))?.trim() ?? "";
  const dateMatch = titleCell.match(dateRangePattern);
  const start = dateMatch ? parseDatePart(dateMatch[1]) : null;
  const end = dateMatch ? parseDatePart(dateMatch[2]) : null;
  const expenseHeaderIndex = rows.findIndex((row) =>
    normalizeLabel(row[0] ?? "") === "expense" && normalizeLabel(row[1] ?? "") === "price",
  );
  const rowsAfterHeader = rows.slice(expenseHeaderIndex + 1);
  const firstBlankRow = rowsAfterHeader.findIndex((row) => row.every((cell) => !cell.trim()));
  const expenseRows = expenseHeaderIndex === -1
    ? rows
    : firstBlankRow === -1 ? rowsAfterHeader : rowsAfterHeader.slice(0, firstBlankRow);
  const expenses = expenseRows
    .flatMap((cells, index) => {
      const label = cells[0]?.trim() ?? "";
      const amount = parseCurrency(cells[1] ?? "");
      const normalizedLabel = normalizeLabel(label);
      return label && amount !== null && !normalizedLabel.includes("total") && !normalizedLabel.includes("paid") && !normalizedLabel.startsWith("expenses ")
        ? [{ label, amount, rowNumber: expenseHeaderIndex === -1 ? index + 1 : expenseHeaderIndex + index + 2 }]
        : [];
    });
  const totalRow = rawRows.find((row) => normalizeLabel(row.cells[0] ?? "").replace(/\s+/g, " ") === "grand total" || normalizeLabel(row.cells[0] ?? "") === "total");
  const perPersonRow = rawRows.find((row) => normalizeLabel(row.cells[0] ?? "").includes("per person"));
  const listedTotal = totalRow ? parseCurrency(totalRow.cells[1] ?? "") : null;
  const calculatedTotal = expenses.length ? expenses.reduce((sum, expense) => sum + expense.amount, 0) : null;
  const sharedCostNote = rows.some((row) => row.some((cell) => /every price listed is the total for .+ and .+/i.test(cell)));
  const perPersonTotal = sharedCostNote && calculatedTotal !== null
    ? calculatedTotal / 2
    : perPersonRow ? parseCurrency(perPersonRow.cells[1] ?? "") : null;
  const durationDays = start && end ? Math.round((end.getTime() - start.getTime()) / 86400000) + 1 : null;
  const issues = listedTotal !== null && calculatedTotal !== null && Math.abs(listedTotal - calculatedTotal) > 0.01
    ? [{
      source: "vacationFinances" as const,
      tab,
      rowNumber: totalRow!.location.rowNumber,
      field: "Grand total",
      message: "Recorded grand total differs from the sum of listed expenses.",
      value: totalRow!.cells[1],
    }]
    : [];
  return {
    data: [{
      name: tab,
      dateLabel: dateMatch?.[0] ?? null,
      startDate: formatDate(start),
      endDate: formatDate(end),
      year: start?.getUTCFullYear() ?? null,
      durationDays,
      total: calculatedTotal ?? listedTotal,
      perPersonTotal,
      expenses,
      rows: rawRows,
      location: { source: "vacationFinances", tab, rowNumber: 1 },
    }],
    issues,
  };
}
