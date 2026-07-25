import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  getSavingsGoals,
  getSavingsContributions,
  totalsByGoal,
  availableByIncomeCat,
} from "@/lib/data/savings";
import { getEntries } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { SavingsManager } from "@/components/SavingsManager";
import { BottomNav } from "@/components/BottomNav";

export default async function SavingsPage() {
  const [goals, contributions, entries, categories, momoTransactions] =
    await Promise.all([
    getSavingsGoals(),
    getSavingsContributions(),
    getEntries(2000),
    getCategories(),
    getMomoAdvanceTransactions(),
  ]);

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
          <h1 className="text-lg font-semibold text-foreground">Savings goals</h1>
        </header>

        <p className="text-sm text-muted">
          Deposits count as outflows: they reduce your net balance and the
          selected income wallet. Withdrawals release that money and can be
          earmarked for an expense category.
        </p>

        <SavingsManager
          goals={goals}
          totalsByGoal={totalsByGoal(contributions)}
          categories={categories}
          availableByIncomeCat={availableByIncomeCat(
            entries,
            contributions,
            momoTransactions
          )}
        />
      </main>

      <BottomNav />
    </>
  );
}
