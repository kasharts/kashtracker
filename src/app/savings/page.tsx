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
import { SavingsManager } from "@/components/SavingsManager";
import { BottomNav } from "@/components/BottomNav";

export default async function SavingsPage() {
  const [goals, contributions, entries, categories] = await Promise.all([
    getSavingsGoals(),
    getSavingsContributions(),
    getEntries(2000),
    getCategories(),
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
          Deposits pull from an income category&apos;s available balance;
          withdrawals are earmarked for an expense category and offset that
          category&apos;s budget for the month.
        </p>

        <SavingsManager
          goals={goals}
          totalsByGoal={totalsByGoal(contributions)}
          categories={categories}
          availableByIncomeCat={availableByIncomeCat(entries, contributions)}
        />
      </main>

      <BottomNav />
    </>
  );
}
