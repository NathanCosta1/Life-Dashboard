import { loadInvestmentData } from "./investing-data";
import { loadNetWorthData } from "./net-worth-data";
import { buildSavingsRateModel } from "./savings-rate";

export async function loadSavingsRateData() {
  const [investments, netWorth] = await Promise.all([loadInvestmentData(), loadNetWorthData()]);
  const cashIssues = netWorth.issues.filter((issue) => issue.field === "cashSavings" || issue.field === "date");
  return buildSavingsRateModel(
    investments,
    netWorth.cashSavingsSnapshots,
    [...investments.issues, ...cashIssues],
  );
}
