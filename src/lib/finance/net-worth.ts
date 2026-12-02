import type { AnnualMetricPoint, CashSavingsSnapshot, NetWorthPoint, ParseResult, SourceLocation } from "./types";
import { findHeaderIndex, normalizeLabel, parseCurrency, parseYear } from "./parsers";

function issue(
  location: SourceLocation,
  message: string,
  field: string,
  value?: string,
) {
  return { ...location, field, message, value };
}

export function parseNetWorthPoints(
  rows: readonly (readonly string[])[],
  tab = "Net Worth",
): ParseResult<NetWorthPoint> {
  const data: NetWorthPoint[] = [];
  const issues = [];
  const headerIndex = rows.findIndex(
    (row) =>
      findHeaderIndex(row, (cell) => cell === "year") !== -1 &&
      findHeaderIndex(row, (cell) => cell === "net worth") !== -1,
  );

  if (headerIndex === -1) {
    return {
      data,
      issues: [
        issue(
          { source: "netWorth", tab, rowNumber: 1 },
          "Could not find a Year and Net Worth block.",
          "headers",
        ),
      ],
    };
  }

  const header = rows[headerIndex];
  const yearIndex = findHeaderIndex(header, (cell) => cell === "year");
  const netWorthIndex = findHeaderIndex(header, (cell) => cell === "net worth");

  for (let index = headerIndex + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (row.every((cell) => !cell.trim())) continue;

    const location = { source: "netWorth" as const, tab, rowNumber: index + 1 };
    const year = parseYear(row[yearIndex] ?? "");
    const netWorth = parseCurrency(row[netWorthIndex] ?? "");
    if (year === null && netWorth === null) continue;
    if (year === null) issues.push(issue(location, "Invalid year.", "year", row[yearIndex]));
    if (netWorth === null) {
      issues.push(issue(location, "Invalid net worth amount.", "netWorth", row[netWorthIndex]));
    }
    if (year !== null && netWorth !== null) data.push({ year, netWorth, location });
  }

  return { data, issues };
}

function parseBalanceSheetDate(raw: string): string | null {
  const match = raw.trim().match(/^([A-Za-z]+)\s+(\d{1,2})\s+(\d{4})$/);
  if (!match) return null;
  const month = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
  ].findIndex((name) => name.startsWith(match[1].toLowerCase()));
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (month === -1) return null;
  const date = new Date(Date.UTC(year, month, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) return null;
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseCashSavingsSnapshots(
  rows: readonly (readonly string[])[],
  tab = "Net Worth",
): ParseResult<CashSavingsSnapshot> {
  const data: CashSavingsSnapshot[] = [];
  const issues = [];

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (normalizeLabel(row[0] ?? "") !== "balance sheet") continue;

    const location = { source: "netWorth" as const, tab, rowNumber: index + 1 };
    const date = parseBalanceSheetDate(row[1] ?? "");
    if (!date) {
      issues.push(issue(location, "Balance sheet snapshot date could not be parsed.", "date", row[1]));
      continue;
    }

    let blockEnd = index + 1;
    while (blockEnd < rows.length && normalizeLabel(rows[blockEnd][0] ?? "") !== "balance sheet") blockEnd += 1;
    const cashHeaderIndex = rows.findIndex((candidate, candidateIndex) =>
      candidateIndex > index
      && candidateIndex < blockEnd
      && normalizeLabel(candidate[0] ?? "") === "cash/cash equivalents",
    );

    if (cashHeaderIndex === -1) {
      data.push({ date, total: null, location });
      issues.push(issue(location, "Cash and cash equivalents were not recorded for this snapshot.", "cashSavings"));
      continue;
    }

    const aggregateRaw = rows[cashHeaderIndex][1] ?? "";
    if (aggregateRaw.trim()) {
      const aggregate = parseCurrency(aggregateRaw);
      if (aggregate === null) {
        data.push({ date, total: null, location });
        issues.push(issue(location, "Cash and cash equivalents total could not be parsed.", "cashSavings", aggregateRaw));
      } else {
        data.push({ date, total: aggregate, location });
      }
      continue;
    }

    let cashEndIndex = cashHeaderIndex + 1;
    while (cashEndIndex < blockEnd) {
      const label = normalizeLabel(rows[cashEndIndex][0] ?? "");
      if (["investments", "liabilities", "net worth"].includes(label)) break;
      cashEndIndex += 1;
    }

    const accountRows = rows.slice(cashHeaderIndex + 1, cashEndIndex)
      .map((accountRow, offset) => ({ accountRow, rowNumber: cashHeaderIndex + offset + 2 }))
      .filter(({ accountRow }) => String(accountRow[0] ?? "").trim());
    let complete = accountRows.length > 0;
    let total = 0;
    for (const { accountRow, rowNumber } of accountRows) {
      const rawAmount = accountRow[1] ?? "";
      const amount = parseCurrency(rawAmount);
      if (amount === null) {
        complete = false;
        issues.push(issue(
          { source: "netWorth", tab, rowNumber },
          rawAmount.trim() ? "Cash account balance could not be parsed." : "Cash account balance is missing.",
          "cashSavings",
          rawAmount,
        ));
      } else {
        total += amount;
      }
    }
    if (!accountRows.length) {
      issues.push(issue(location, "No cash account balances were recorded for this snapshot.", "cashSavings"));
    }
    data.push({ date, total: complete ? total : null, location });
  }

  return { data, issues };
}

export function parseAnnualMetric(
  rows: readonly (readonly string[])[],
  metric: "income" | "expenses",
  tab = metric === "income" ? "Income" : "Expenses",
): ParseResult<AnnualMetricPoint> {
  const data: AnnualMetricPoint[] = [];
  const issues = [];
  const headerIndex = rows.findIndex((row) => {
    const yearIndex = findHeaderIndex(row, (cell) => cell === "year");
    const metricIndex = findHeaderIndex(row, (cell) => {
      const label = normalizeLabel(cell);
      return label === metric || label.endsWith(` ${metric}`);
    });
    return yearIndex !== -1 && metricIndex !== -1;
  });

  if (headerIndex === -1) {
    return {
      data,
      issues: [issue({ source: "netWorth", tab, rowNumber: 1 }, "Required headers were not found.", "headers")],
    };
  }

  const header = rows[headerIndex];
  const yearIndex = findHeaderIndex(header, (cell) => cell === "year");
  const valueIndex = findHeaderIndex(header, (cell) => {
    const label = normalizeLabel(cell);
    return label === metric || label.endsWith(` ${metric}`);
  });
  for (let index = headerIndex + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (row.every((cell) => !cell.trim())) continue;
    const location = { source: "netWorth" as const, tab, rowNumber: index + 1 };
    const year = parseYear(row[yearIndex] ?? "");
    const value = parseCurrency(row[valueIndex] ?? "");
    if (year === null && value === null) continue;
    if (year === null) issues.push(issue(location, "Invalid year.", "year", row[yearIndex]));
    if (value === null) issues.push(issue(location, `Invalid ${metric} amount.`, metric, row[valueIndex]));
    if (year !== null && value !== null) data.push({ year, value, metric, location });
  }
  return { data, issues };
}
