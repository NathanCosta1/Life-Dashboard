import type { InvestmentData } from "./investing-data";
import type { CashSavingsSnapshot, ValidationIssue } from "./types";

export const GROSS_ANNUAL_INCOME = 123_000;
export const SAVINGS_RATE_DEFINITION =
  "Savings rate = (total invested + increase in cash savings) ÷ gross income. Taxes count as spending, not savings.";

export type SavingsRateModel = {
  year: number | null;
  grossIncome: number;
  totalInvested: number | null;
  cashSavingsIncrease: number | null;
  totalSaved: number | null;
  rate: number | null;
  startDate: string | null;
  endDate: string | null;
  issues: string[];
};

function firstDayOfYear(year: number) {
  return `${year}-01-01`;
}

export function buildSavingsRateModel(
  investments: InvestmentData,
  snapshots: CashSavingsSnapshot[],
  sourceIssues: ValidationIssue[] = [],
  grossIncome = GROSS_ANNUAL_INCOME,
): SavingsRateModel {
  const years = [...new Set(investments.months.map((month) => month.year))].sort((a, b) => b - a);
  const year = years.find((candidate) => {
    const start = snapshots.find((snapshot) => snapshot.date === firstDayOfYear(candidate));
    const end = snapshots.find((snapshot) => snapshot.date === firstDayOfYear(candidate + 1));
    return start?.total !== null && start?.total !== undefined && end?.total !== null && end?.total !== undefined;
  }) ?? years[0] ?? null;
  const yearMonths = year === null ? [] : investments.months.filter((month) => month.year === year);
  const totalInvested = yearMonths.length
    ? yearMonths.reduce((sum, month) => sum + month.total, 0)
    : null;
  const start = year === null ? null : snapshots.find((snapshot) => snapshot.date === firstDayOfYear(year)) ?? null;
  const end = year === null ? null : snapshots.find((snapshot) => snapshot.date === firstDayOfYear(year + 1)) ?? null;
  const startTotal = start?.total ?? null;
  const endTotal = end?.total ?? null;
  const cashSavingsIncrease = startTotal !== null && endTotal !== null
    ? endTotal - startTotal
    : null;
  const hasCashSnapshots = cashSavingsIncrease !== null;
  const totalSaved = totalInvested !== null && cashSavingsIncrease !== null
    ? totalInvested + cashSavingsIncrease
    : null;
  const issues = sourceIssues.map((sourceIssue) => sourceIssue.message);
  if (totalInvested === null) issues.push("No tracked investment totals are available for the savings-rate period.");
  if (!hasCashSnapshots) issues.push("Cash savings need complete January 1 snapshots for consecutive years.");
  if (grossIncome <= 0) issues.push("Gross income must be greater than zero to calculate a savings rate.");

  return {
    year,
    grossIncome,
    totalInvested,
    cashSavingsIncrease,
    totalSaved,
    rate: totalSaved !== null && grossIncome > 0 ? totalSaved / grossIncome : null,
    startDate: start?.date ?? null,
    endDate: end?.date ?? null,
    issues,
  };
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatSavingsRateBreakdown(model: SavingsRateModel) {
  if (
    model.year === null
    || model.totalInvested === null
    || model.cashSavingsIncrease === null
    || model.totalSaved === null
    || model.startDate === null
    || model.endDate === null
  ) {
    const reason = [...new Set(model.issues)].join(" ");
    return reason || "A complete investment total and consecutive January 1 cash snapshots are required.";
  }
  return `${model.year}: ${currency.format(model.totalInvested)} invested + ${currency.format(model.cashSavingsIncrease)} cash savings change (${model.startDate} to ${model.endDate}) = ${currency.format(model.totalSaved)} ÷ ${currency.format(model.grossIncome)} gross income.`;
}

export function formatSavingsRate(model: SavingsRateModel) {
  return model.rate === null
    ? "Not calculated"
    : new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format(model.rate);
}
