import { Bell, Sparkles } from "lucide-react";
import Link from "next/link";
import { BalanceCard } from "@/components/BalanceCard";
import { IncomeSources } from "@/components/IncomeSources";
import { RecentActivity } from "@/components/RecentActivity";
import { BottomNav } from "@/components/BottomNav";
import { createClient } from "@/lib/supabase/server";
import { getAllEntries, isThisMonth } from "@/lib/data/entries";
import { getCategories, categoriesByTypeKey } from "@/lib/data/categories";
import {
  availableByIncomeCat,
  getSavingsContributions,
} from "@/lib/data/savings";
import {
  getMomoAdvanceTransactions,
} from "@/lib/data/momo-advance";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";
import { getLoans } from "@/lib/data/loans";
import { getRecurringRules } from "@/lib/data/recurring";
import { buildCashFlowForecast, calculatePortfolioCash, todayInKampala } from "@/lib/forecast";
import { ForecastPreview } from "@/components/ForecastPreview";
import { getBills } from "@/lib/data/bills";
import { BillsPreview } from "@/components/BillsPreview";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [entries, categories, contributions, momoTransactions, transfers, loanTransactions, loans, recurringRules, bills] =
    await Promise.all([
    getAllEntries(),
    getCategories(),
    getSavingsContributions(),
    getMomoAdvanceTransactions(),
    getWalletTransfers(),
    getLoanTransactions(),
    getLoans(),
    getRecurringRules(),
    getBills(),
  ]);
  const catMap = categoriesByTypeKey(categories);
  const incomeCategories = categories
    .filter((c) => c.type === "income")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const income = entries.filter((e) => e.type === "income");
  const expenses = entries.filter((e) => e.type === "expense");

  // Money moved into savings is set aside — treat it like an outflow so
  // Net Balance always reflects what's actually free to spend. Withdrawals
  // (negative contributions) release money back and add to the balance.
  const balance = calculatePortfolioCash(
    entries,
    contributions,
    momoTransactions,
    loanTransactions
  );
  const forecast = buildCashFlowForecast({
    currentCash: balance,
    entries,
    recurringRules,
    loans,
    loanTransactions,
    bills,
    today: todayInKampala(),
  });

  const incomeThisMonth = income
    .filter((e) => isThisMonth(e.date))
    .reduce((sum, e) => sum + e.amount, 0);
  const expenseThisMonth = expenses
    .filter((e) => isThisMonth(e.date))
    .reduce((sum, e) => sum + e.amount, 0);
  const savingsThisMonth = contributions
    .filter((contribution) => isThisMonth(contribution.date))
    .reduce((sum, contribution) => sum + contribution.amount, 0);
  const outflowThisMonth = Math.max(expenseThisMonth + savingsThisMonth, 0);
  const momoRepaymentsThisMonth = momoTransactions
    .filter(
      (transaction) =>
        transaction.kind === "repayment" && isThisMonth(transaction.date)
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const totalOutflowThisMonth = outflowThisMonth + momoRepaymentsThisMonth;
  const loanRepaymentsThisMonth = loanTransactions
    .filter((transaction) => transaction.kind === "repayment" && isThisMonth(transaction.date))
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const incomeAmountsByKey: Record<string, number> = {};
  for (const e of income) {
    if (!isThisMonth(e.date)) continue;
    incomeAmountsByKey[e.cat] = (incomeAmountsByKey[e.cat] ?? 0) + e.amount;
  }

  const recent = entries.slice(0, 6);

  const firstName =
    typeof user?.user_metadata?.display_name === "string" &&
    user.user_metadata.display_name.trim()
      ? user.user_metadata.display_name.trim()
      : user?.email?.split("@")[0] ?? "there";

  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white p-1 text-sm font-bold text-ink ring-2 ring-white/15">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-gold">
                {firstName.slice(0, 1).toUpperCase()}
              </div>
            </div>
            <div>
              <p className="text-[10px] text-white/40">Welcome back</p>
              <h1 className="text-sm font-semibold capitalize text-foreground">
                {firstName}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/assistant"
              aria-label="AI Assistant"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"
            >
              <Sparkles size={16} />
            </Link>
            <Link
              href="/history"
              prefetch={false}
              aria-label="Notifications"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"
            >
              <Bell size={16} />
            </Link>
          </div>
        </header>

        <BalanceCard
          balance={balance}
          incomeThisMonth={incomeThisMonth}
          expenseThisMonth={totalOutflowThisMonth + loanRepaymentsThisMonth}
        />

        <ForecastPreview forecast={forecast} />

        <BillsPreview bills={bills} today={todayInKampala()} />

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
            Income wallets
            </h2>
            <Link href="/categories" className="text-[10px] text-white/40">
              View all
            </Link>
          </div>
          <IncomeSources
            categories={incomeCategories}
            earnedThisMonthByKey={incomeAmountsByKey}
            walletByKey={availableByIncomeCat(
              entries,
              contributions,
              momoTransactions,
              transfers,
              loanTransactions
            )}
          />
        </section>

        <RecentActivity entries={recent} categoriesByTypeKey={catMap} />
      </main>

      <BottomNav />
    </>
  );
}
