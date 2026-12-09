import { BudgetDashboard } from "@/components/finance/budget-dashboard";
import { FinanceLock } from "@/components/finance/finance-lock";
import { isFinanceUnlocked } from "@/lib/finance/access";
import { loadBudgetData, loadSavingsRateData } from "@/lib/finance";

export default async function BudgetPage() {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;

  const [data, savingsRate] = await Promise.all([loadBudgetData(), loadSavingsRateData()]);
  return <BudgetDashboard data={data} savingsRate={savingsRate} />;
}
