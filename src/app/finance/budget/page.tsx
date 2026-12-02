import { BudgetDashboard } from "@/components/finance/budget-dashboard";
import { loadBudgetData, loadSavingsRateData } from "@/lib/finance";

export default async function BudgetPage() {
  const [data, savingsRate] = await Promise.all([loadBudgetData(), loadSavingsRateData()]);
  return <BudgetDashboard data={data} savingsRate={savingsRate} />;
}
