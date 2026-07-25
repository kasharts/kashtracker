import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getEntries, isThisMonth } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getBudgets, budgetsByCat } from "@/lib/data/budgets";
import {
  getSavingsContributions,
  withdrawalsThisMonthByExpenseCat,
} from "@/lib/data/savings";
import { BudgetManager } from "@/components/BudgetManager";
import { BottomNav } from "@/components/BottomNav";

export default async function BudgetsPage() {
  const [entries, categories, budgets, contributions] = await Promise.all([
    getEntries(2000),
    getCategories(),
    getBudgets(),
    getSavingsContributions(),
  ]);

  const expenseCategories = categories
    .filter((c) => c.type === "expense")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const spendByCat: Record<string, number> = {};
  for (const e of entries) {
    if (e.type !== "expense" || !isThisMonth(e.date)) continue;
    spendByCat[e.cat] = (spendByCat[e.cat] ?? 0) + e.amount;
  }

  // Money withdrawn from savings and earmarked for a category this month
  // already "pre-paid" that spend — it didn't come out of fresh income, so
  // it shouldn't also eat into the category's budget.
  const coveredBySavings = withdrawalsThisMonthByExpenseCat(contributions, isThisMonth);
  for (const cat of Object.keys(coveredBySavings)) {
    spendByCat[cat] = Math.max((spendByCat[cat] ?? 0) - coveredBySavings[cat], 0);
  }

  return (
    <>
      <main className="flex-1 space-y-6 px-4 pb-32 pt-6">
        <header className="flex items-center gap-3">
          <Link
            href="/profile"
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-foreground ring-1 ring-border"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-lg font-semibold text-foreground">Budgets</h1>
        </header>

        <p className="text-sm text-muted">
          Set a monthly spending limit per category. Bars turn gold near the
          limit and red once you&apos;re over it. Spend covered by a savings
          withdrawal earmarked for that category doesn&apos;t count against it.
        </p>

        <BudgetManager
          categories={expenseCategories}
          budgetsByCat={budgetsByCat(budgets)}
          spendByCat={spendByCat}
        />
      </main>

      <BottomNav />
    </>
  );
}
