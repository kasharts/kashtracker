import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { ForecastDashboard } from "@/components/ForecastDashboard";
import { getAllEntries } from "@/lib/data/entries";
import { getRecurringRules } from "@/lib/data/recurring";
import { getSavingsContributions } from "@/lib/data/savings";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getLoans, getLoanTransactions } from "@/lib/data/loans";
import { getBills } from "@/lib/data/bills";
import { buildCashFlowForecast, calculatePortfolioCash, todayInKampala, type ForecastScenario } from "@/lib/forecast";

export default async function ForecastPage({ searchParams }: { searchParams: Promise<{ days?: string; scenario?: string }> }) {
  const params = await searchParams;
  const horizonDays = params.days === "60" ? 60 : params.days === "90" ? 90 : 30;
  const scenario: ForecastScenario = params.scenario === "conservative" || params.scenario === "optimistic" ? params.scenario : "expected";
  const [entries, recurring, savings, momo, loans, loanTransactions, bills] = await Promise.all([
    getAllEntries(), getRecurringRules(), getSavingsContributions(),
    getMomoAdvanceTransactions(), getLoans(), getLoanTransactions(),
    getBills(),
  ]);
  const currentCash = calculatePortfolioCash(entries, savings, momo, loanTransactions);
  const forecast = buildCashFlowForecast({ currentCash, entries, recurringRules: recurring, loans, loanTransactions, bills, today: todayInKampala(), horizonDays, scenario });
  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header className="flex items-center gap-3"><Link href="/" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"><ArrowLeft size={16} /></Link><div><h1 className="text-xl font-semibold tracking-tight">Cash-flow forecast</h1><p className="text-xs text-muted">See what your balance may look like ahead</p></div></header>
        <ForecastDashboard forecast={forecast} />
      </main>
      <BottomNav />
    </>
  );
}
