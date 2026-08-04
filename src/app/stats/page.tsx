import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { getAllEntries } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getSavingsContributions } from "@/lib/data/savings";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getLoanTransactions } from "@/lib/data/loans";
import { computeStats } from "@/lib/stats";
import { StatBar } from "@/components/StatBar";
import { BottomNav } from "@/components/BottomNav";
import { formatUGX } from "@/lib/format";
import { MonthFilter } from "@/components/MonthFilter";
import { dateForMonth, monthLabel, normalizeMonth } from "@/lib/date-filter";

function ChangeBadge({ pct }: { pct: number | null }) {
  if (pct === null)
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-muted">
        <Minus size={12} /> new
      </span>
    );
  const isUp = pct > 0;
  const isFlat = Math.round(pct) === 0;
  const Icon = isFlat ? Minus : isUp ? TrendingUp : TrendingDown;
  const color = isFlat ? "text-muted" : isUp ? "text-income" : "text-expense";
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon size={12} />
      {Math.abs(Math.round(pct))}% vs last month
    </span>
  );
}

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: requestedMonth } = await searchParams;
  const selectedMonth = normalizeMonth(requestedMonth);
  const [entries, categories, contributions, momoTransactions, loanTransactions] =
    await Promise.all([
    getAllEntries(),
    getCategories(),
    getSavingsContributions(),
    getMomoAdvanceTransactions(),
    getLoanTransactions(),
  ]);
  const stats = computeStats(
    entries,
    dateForMonth(selectedMonth),
    contributions,
    momoTransactions,
    loanTransactions
  );

  const incomeCategories = categories
    .filter((c) => c.type === "income")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const expenseCategories = categories
    .filter((c) => c.type === "expense")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const maxIncome = Math.max(
    ...Object.values(stats.incomeByCategoryKey),
    1
  );
  const maxExpense = Math.max(
    ...Object.values(stats.expenseByCategoryKey),
    stats.savingsThisMonth,
    stats.momoRepaymentsThisMonth,
    stats.loanRepaymentsThisMonth,
    1
  );
  const maxSplit = Math.max(
    stats.businessVsPersonal.business,
    stats.businessVsPersonal.personal,
    1
  );

  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">
            Performance
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
            Statistics
          </h1>
        </header>

        <MonthFilter month={selectedMonth} />

        <div className="grid grid-cols-2 gap-3">
          <div className="lime-card rounded-[1.5rem] p-4">
            <p className="text-[10px] font-medium text-ink/55">
              Income · {monthLabel(selectedMonth)}
            </p>
            <p className="mt-1 text-lg font-semibold text-ink">
              {formatUGX(stats.mom.incomeThisMonth)}
            </p>
            <div className="mt-1 [&_*]:text-ink/60">
              <ChangeBadge pct={stats.mom.incomeChangePct} />
            </div>
          </div>
          <div className="kash-card rounded-[1.5rem] p-4">
            <p className="text-xs text-muted">
              Outflows · {monthLabel(selectedMonth)}
            </p>
            <p className="mt-1 text-lg font-semibold text-white">
              {formatUGX(stats.mom.expenseThisMonth)}
            </p>
            <div className="mt-1">
              <ChangeBadge pct={stats.mom.expenseChangePct} />
            </div>
          </div>
        </div>

        <section className="kash-card space-y-4 rounded-[1.75rem] p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Income by source
          </h2>
          <div className="space-y-3">
            {incomeCategories.map((c) => (
              <StatBar
                key={c.id}
                label={c.label}
                amount={stats.incomeByCategoryKey[c.key] ?? 0}
                max={maxIncome}
                color={c.color}
              />
            ))}
          </div>
        </section>

        <section className="kash-card space-y-4 rounded-[1.75rem] p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Outflows by category
          </h2>
          <div className="space-y-3">
            {expenseCategories.map((c) => (
              <StatBar
                key={c.id}
                label={c.label}
                amount={stats.expenseByCategoryKey[c.key] ?? 0}
                max={maxExpense}
                color={c.color}
              />
            ))}
            <StatBar
              label="Savings"
              amount={stats.savingsThisMonth}
              max={maxExpense}
              colorClass="bg-gold"
            />
            <StatBar
              label="MoMo Advance repayment"
              amount={stats.momoRepaymentsThisMonth}
              max={maxExpense}
              colorClass="bg-expense"
            />
            <StatBar
              label="Loan repayments"
              amount={stats.loanRepaymentsThisMonth}
              max={maxExpense}
              colorClass="bg-business"
            />
          </div>
        </section>

        <section className="kash-card space-y-4 rounded-[1.75rem] p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Business vs personal spend
          </h2>
          <div className="space-y-3">
            <StatBar
              label="Business"
              amount={stats.businessVsPersonal.business}
              max={maxSplit}
              colorClass="bg-business"
            />
            <StatBar
              label="Personal"
              amount={stats.businessVsPersonal.personal}
              max={maxSplit}
              colorClass="bg-ink"
            />
          </div>
        </section>
      </main>

      <BottomNav />
    </>
  );
}
