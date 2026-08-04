import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  getSavingsGoals,
  getSavingsContributions,
  totalsByGoal,
  availableByIncomeCat,
} from "@/lib/data/savings";
import { getAllEntries } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";
import { SavingsManager } from "@/components/SavingsManager";
import { BottomNav } from "@/components/BottomNav";

export default async function SavingsPage() {
  const [goals, contributions, entries, categories, momoTransactions, transfers, loans] =
    await Promise.all([
    getSavingsGoals(),
    getSavingsContributions(),
    getAllEntries(),
    getCategories(),
    getMomoAdvanceTransactions(),
    getWalletTransfers(),
    getLoanTransactions(),
  ]);

  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header className="flex items-center gap-3">
          <Link
            href="/profile"
            aria-label="Back"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Savings goals</h1>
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
            momoTransactions,
            transfers,
            loans
          )}
        />
      </main>

      <BottomNav />
    </>
  );
}
