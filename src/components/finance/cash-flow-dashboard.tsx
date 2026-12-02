"use client";

import type { CashFlowDashboardModel } from "@/lib/finance/cash-flow-model";
import {
  formatSavingsRate,
  formatSavingsRateBreakdown,
  SAVINGS_RATE_DEFINITION,
  type SavingsRateModel,
} from "@/lib/finance/savings-rate";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function formatCurrency(value: number | null) {
  return value === null ? "—" : currency.format(value);
}

function valueLabel(value: number | null) {
  return value === null ? "No record" : formatCurrency(value);
}

export function CashFlowDashboard({ model, savingsRate }: { model: CashFlowDashboardModel; savingsRate: SavingsRateModel }) {
  const latest = model.latest;
  const max = Math.max(...model.years.flatMap((year) => [year.income?.value ?? 0, year.expenses?.value ?? 0]), 1);
  return (
    <div className="min-h-screen px-6 py-8 sm:px-10 lg:px-12">
      <p className="text-sm font-medium text-muted-foreground">Finance / Income &amp; expenses</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Income &amp; expenses</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">Annual income and expense records are shown below. The savings rate uses the same tracked-investment and cash-change definition as the other Finance pages.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">Gross income{savingsRate.year ? ` · ${savingsRate.year}` : ""}</p><p className="mt-3 text-3xl font-semibold tabular-nums">{formatCurrency(savingsRate.grossIncome)}</p><p className="mt-1 text-xs text-muted-foreground">User-provided annual salary</p></div>
        <div className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">Total invested</p><p className="mt-3 text-3xl font-semibold tabular-nums">{formatCurrency(savingsRate.totalInvested)}</p><p className="mt-1 text-xs text-muted-foreground">Tracked {savingsRate.year ?? "annual"} total</p></div>
        <div className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">Cash savings increase</p><p className="mt-3 text-3xl font-semibold tabular-nums">{formatCurrency(savingsRate.cashSavingsIncrease)}</p><p className="mt-1 text-xs text-muted-foreground">Change between January 1 snapshots</p></div>
        <div className="rounded-xl border bg-card p-5"><p className="text-sm text-muted-foreground">Savings rate{savingsRate.year ? ` · ${savingsRate.year}` : ""}</p><p className="mt-3 text-3xl font-semibold tabular-nums">{formatSavingsRate(savingsRate)}</p><p className="mt-1 text-xs text-muted-foreground">Invested plus cash change ÷ gross income</p></div>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">{SAVINGS_RATE_DEFINITION} {formatSavingsRateBreakdown(savingsRate)}</p>
      {latest ? (
        <>
          <section className="mt-6 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-medium">Annual comparison</h2><p className="mt-1 text-sm text-muted-foreground">Missing records remain distinct from recorded zero values.</p></div><div className="flex gap-3 text-xs text-muted-foreground"><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-cyan-400" />Income</span><span><i className="mr-1 inline-block h-2 w-2 rounded-full bg-violet-400" />Expenses</span></div></div>
            <div className="mt-6 flex h-72 items-end gap-4 overflow-x-auto border-b border-border pb-8">
              {model.years.map((row) => <div key={row.year} className="flex h-full min-w-16 flex-1 items-end justify-center gap-1 text-center">
                <div className="flex h-full flex-1 flex-col justify-end"><div className="rounded-t-md bg-cyan-400/80" style={{ height: `${row.income ? Math.max(3, (row.income.value / max) * 88) : 0}%` }} title={`${row.year} income: ${valueLabel(row.income?.value ?? null)}`} /><span className="mt-2 text-xs text-muted-foreground">{row.year}</span></div>
                <div className="flex h-full flex-1 flex-col justify-end"><div className="rounded-t-md bg-violet-400/80" style={{ height: `${row.expenses ? Math.max(3, (row.expenses.value / max) * 88) : 0}%` }} title={`${row.year} expenses: ${valueLabel(row.expenses?.value ?? null)}`} /><span className="mt-2 text-xs text-transparent">{row.year}</span></div>
              </div>)}
            </div>
          </section>
          <section className="mt-6 rounded-xl border bg-card p-5">
            <h2 className="font-medium">Yearly details</h2>
            <div className="mt-4 divide-y">{model.years.map((row) => <div key={row.year} className="grid gap-2 py-4 text-sm sm:grid-cols-4 sm:items-center"><span className="font-medium">{row.year}</span><span className="text-muted-foreground">Income <strong className="ml-1 font-medium text-foreground">{valueLabel(row.income?.value ?? null)}</strong></span><span className="text-muted-foreground">Expenses <strong className="ml-1 font-medium text-foreground">{valueLabel(row.expenses?.value ?? null)}</strong></span><span className="text-muted-foreground">Income less expenses <strong className="ml-1 font-medium text-foreground">{formatCurrency(row.savings)}</strong></span></div>)}</div>
          </section>
        </>
      ) : <div className="mt-8 rounded-xl border border-dashed bg-card p-8"><p className="font-medium">No income or expense records are available.</p><p className="mt-2 text-sm text-muted-foreground">No usable annual records are available yet.</p></div>}
    </div>
  );
}
