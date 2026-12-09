import { redirect } from "next/navigation";
import { FinanceLock } from "@/components/finance/finance-lock";
import { isFinanceUnlocked } from "@/lib/finance/access";

export default async function VacationsPage() {
  if (!(await isFinanceUnlocked())) return <FinanceLock />;
  redirect("/trips");
}
