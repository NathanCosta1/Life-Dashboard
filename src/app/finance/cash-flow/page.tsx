import { CashFlowDashboard } from "@/components/finance/cash-flow-dashboard";
import { FinanceLock } from "@/components/finance/finance-lock";
import { buildCashFlowDashboardModel, loadNetWorthData, loadSavingsRateData } from "@/lib/finance";
import { isFinanceUnlocked } from "@/lib/finance/access";

export default async function CashFlowPage() {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;

  const [data, savingsRate] = await Promise.all([loadNetWorthData(), loadSavingsRateData()]);
  return <CashFlowDashboard model={buildCashFlowDashboardModel(data)} savingsRate={savingsRate} />;
}
