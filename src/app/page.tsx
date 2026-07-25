import { Bell } from "lucide-react";
import { BalanceCard } from "@/components/BalanceCard";
import { IncomeSources } from "@/components/IncomeSources";
import { RecentActivity } from "@/components/RecentActivity";
import { BottomNav } from "@/components/BottomNav";
import { createClient } from "@/lib/supabase/server";
import { getEntries, isThisMonth } from "@/lib/data/entries";
import { getCategories, categoriesByTypeKey } from "@/lib/data/categories";
import {
  availableByIncomeCat,
  getSavingsContributions,
} from "@/lib/data/savings";
import {
  getMomoAdvanceTransactions,
  momoAdvanceSummary,
} from "@/lib/data/momo-advance";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [entries, categories, contributions, momoTransactions] =
    await Promise.all([
    getEntries(),
    getCategories(),
    getSavingsContributions(),
    getMomoAdvanceTransactions(),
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
  const netSavingsHeld = contributions.reduce((sum, c) => sum + c.amount, 0);
  const momoSummary = momoAdvanceSummary(momoTransactions);

  const balance =
    income.reduce((sum, e) => sum + e.amount, 0) -
    expenses.reduce((sum, e) => sum + e.amount, 0) -
    netSavingsHeld +
    momoSummary.cashImpact;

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

  const incomeAmountsByKey: Record<string, number> = {};
  for (const e of income) {
    if (!isThisMonth(e.date)) continue;
    incomeAmountsByKey[e.cat] = (incomeAmountsByKey[e.cat] ?? 0) + e.amount;
  }

  const recent = entries.slice(0, 6);

  const firstName = user?.email?.split("@")[0] ?? "there";

  return (
    <>
      <main className="flex-1 space-y-6 px-4 pb-32 pt-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted">Welcome back</p>
            <h1 className="text-lg font-semibold capitalize text-foreground">
              {firstName}
            </h1>
          </div>
          <button
            aria-label="Notifications"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-foreground ring-1 ring-border"
          >
            <Bell size={18} />
          </button>
        </header>

        <BalanceCard
          balance={balance}
          incomeThisMonth={incomeThisMonth}
          expenseThisMonth={totalOutflowThisMonth}
        />

        <section>
          <h2 className="mb-3 text-sm font-semibold text-foreground">
            Income wallets
          </h2>
          <IncomeSources
            categories={incomeCategories}
            earnedThisMonthByKey={incomeAmountsByKey}
            walletByKey={availableByIncomeCat(
              entries,
              contributions,
              momoTransactions
            )}
          />
        </section>

        <RecentActivity entries={recent} categoriesByTypeKey={catMap} />
      </main>

      <BottomNav />
    </>
  );
}
