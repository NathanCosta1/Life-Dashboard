import { InvestingDashboard } from "@/components/finance/investing-dashboard";
import { FinanceLock } from "@/components/finance/finance-lock";
import { buildInvestmentDashboardModel, loadInvestmentData } from "@/lib/finance";
import { isFinanceUnlocked } from "@/lib/finance/access";

type InvestingPageProps = {
  searchParams: Promise<{ year?: string; view?: string }>;
};

export default async function InvestingPage({ searchParams }: InvestingPageProps) {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;

  const params = await searchParams;
  const data = await loadInvestmentData();
  const selectedYear = params.year ? Number(params.year) : undefined;
  const model = buildInvestmentDashboardModel(data, Number.isInteger(selectedYear) ? selectedYear : undefined);
  const emptyTabs = data.tabs.filter((tab) => tab.status === "empty").map((tab) => tab.title);

  return <InvestingDashboard model={model} emptyTabs={emptyTabs} />;
}
