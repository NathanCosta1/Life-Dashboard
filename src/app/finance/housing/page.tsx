import { HousingDashboard } from "@/components/finance/housing-dashboard";
import { FinanceLock } from "@/components/finance/finance-lock";
import { buildHousingDashboardModel, loadHousingData } from "@/lib/finance";
import { isFinanceUnlocked } from "@/lib/finance/access";

export default async function HousingPage() {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;

  const data = await loadHousingData();
  return <HousingDashboard model={buildHousingDashboardModel(data)} />;
}
