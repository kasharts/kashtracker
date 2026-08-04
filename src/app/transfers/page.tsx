import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { TransferManager } from "@/components/TransferManager";
import { getAllEntries } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { availableByIncomeCat, getSavingsContributions } from "@/lib/data/savings";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";

export default async function TransfersPage() {
  const [entries, categories, savings, momo, transfers, loans] = await Promise.all([
    getAllEntries(),
    getCategories(),
    getSavingsContributions(),
    getMomoAdvanceTransactions(),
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
          <Link href="/profile" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Wallet transfers</h1>
            <p className="text-xs text-muted">Move money between income wallets</p>
          </div>
        </header>
        <TransferManager
          categories={incomeCategories}
          balances={availableByIncomeCat(entries, savings, momo, transfers, loans)}
          transfers={transfers}
        />
      </main>
      <BottomNav />
    </>
  );
}
