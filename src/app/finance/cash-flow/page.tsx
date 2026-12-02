import { CashFlowDashboard } from "@/components/finance/cash-flow-dashboard";
import { buildCashFlowDashboardModel, loadNetWorthData, loadSavingsRateData } from "@/lib/finance";

export default async function CashFlowPage() {
  const [data, savingsRate] = await Promise.all([loadNetWorthData(), loadSavingsRateData()]);
  return <CashFlowDashboard model={buildCashFlowDashboardModel(data)} savingsRate={savingsRate} />;
}
