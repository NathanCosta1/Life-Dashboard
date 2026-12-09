import { FireDashboard } from "@/components/finance/fire-dashboard";
import { FinanceLock } from "@/components/finance/finance-lock";
import { buildFireDashboardModel, loadInvestmentData, loadNetWorthData } from "@/lib/finance";
import { isFinanceUnlocked } from "@/lib/finance/access";

export default async function FirePage() {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;

  const [netWorth, investments] = await Promise.all([loadNetWorthData(), loadInvestmentData()]);
  return <FireDashboard model={buildFireDashboardModel({ ...netWorth, investments })} />;
}
