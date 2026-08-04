import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { MomoAdvanceManager } from "@/components/MomoAdvanceManager";
import { getCategories } from "@/lib/data/categories";
import { getAllEntries } from "@/lib/data/entries";
import {
  getMomoAdvanceTransactions,
  momoAdvanceSummary,
} from "@/lib/data/momo-advance";
import {
  availableByIncomeCat,
  getSavingsContributions,
} from "@/lib/data/savings";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";

export default async function MomoAdvancePage() {
  const [transactions, entries, savings, categories, transfers, loans] = await Promise.all([
    getMomoAdvanceTransactions(),
    getAllEntries(),
    getSavingsContributions(),
    getCategories(),
    getWalletTransfers(),
    getLoanTransactions(),
  ]);
  const incomeCategories = categories
    .filter((category) => category.type === "income")
    .sort((a, b) => a.sortOrder - b.sortOrder);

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
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              MoMo Advance
            </h1>
            <p className="text-xs text-muted">Track what you borrow and repay</p>
          </div>
        </header>

        <MomoAdvanceManager
          transactions={transactions}
          summary={momoAdvanceSummary(transactions)}
          incomeCategories={incomeCategories}
          walletByCat={availableByIncomeCat(entries, savings, transactions, transfers, loans)}
        />
      </main>
      <BottomNav />
    </>
  );
}
