import { NetWorthDashboard } from "@/components/finance/net-worth-dashboard";
import { FinanceLock } from "@/components/finance/finance-lock";
import { buildNetWorthDashboardModel, loadNetWorthData } from "@/lib/finance";
import { isFinanceUnlocked } from "@/lib/finance/access";

export default async function NetWorthPage() {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;

  const data = await loadNetWorthData();
  return <NetWorthDashboard model={buildNetWorthDashboardModel(data)} />;
}
