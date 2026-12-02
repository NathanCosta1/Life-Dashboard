import { describe, expect, it } from "vitest";
import { parseCashSavingsSnapshots } from "./net-worth";
import { parseInvestmentTab } from "./investing";
import { buildSavingsRateModel, formatSavingsRate } from "./savings-rate";

const cashSnapshots = parseCashSavingsSnapshots([
  ["BALANCE SHEET", "Jan 1 2026"],
  ["ASSETS"],
  ["Cash/Cash Equivalents"],
  ["Checkings (BayCoast)", "$1,797.07"],
  ["HYSA (Discover)", "$6,170.37"],
  ["Investments"],
  ["Roth IRA", "$50,000"],
  ["BALANCE SHEET", "Jan 1 2027"],
  ["ASSETS"],
  ["Cash/Cash Equivalents"],
  ["Checkings (Capital One)", "$7,377.04"],
  ["HYSA (Capital One)", "$5,370.11"],
  ["Investments"],
  ["Roth IRA", "$60,000"],
]).data;

describe("shared savings rate", () => {
  it("uses tracked investment totals and the change in cash across the year", () => {
    const investment = parseInvestmentTab([
      ["Month", "Fidelity", "Total"],
      ["", "Monthly Contributions", ""],
      ["September", "$8,160.57", "$8,160.57"],
      ["October", "$5,440.38", "$5,440.38"],
      ["November", "$5,440.38", "$5,440.38"],
      ["December", "$0.00", "$0.00"],
    ], "2026");
    const model = buildSavingsRateModel({
      months: investment.data,
      tabs: [{ title: "2026", rowCount: 6, columnCount: 3, status: "available" }],
      issues: investment.issues,
    }, cashSnapshots);

    expect(model.year).toBe(2026);
    expect(model.totalInvested).toBeCloseTo(19041.33);
    expect(model.cashSavingsIncrease).toBeCloseTo(4779.71);
    expect(model.totalSaved).toBeCloseTo(23821.04);
    expect(model.rate).toBeCloseTo(23821.04 / 123000, 6);
    expect(formatSavingsRate(model)).toBe("19.4%");
  });

  it("does not turn a missing cash account balance into a zero balance", () => {
    const result = parseCashSavingsSnapshots([
      ["BALANCE SHEET", "Jan 1 2026"],
      ["ASSETS"],
      ["Cash/Cash Equivalents"],
      ["Checking", "$100.00"],
      ["HYSA", ""],
      ["Investments"],
    ]);

    expect(result.data[0].total).toBeNull();
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].message).toContain("missing");
  });
});
