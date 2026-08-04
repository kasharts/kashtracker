import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { LoanManager } from "@/components/LoanManager";
import { getCategories } from "@/lib/data/categories";
import { getAllEntries } from "@/lib/data/entries";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getLoanTransactions, getLoans, loanSummariesById } from "@/lib/data/loans";
import { availableByIncomeCat, getSavingsContributions } from "@/lib/data/savings";
import { getWalletTransfers } from "@/lib/data/transfers";

export default async function LoansPage() {
  const [loans, loanTransactions, categories, entries, savings, momo, transfers] = await Promise.all([
    getLoans(), getLoanTransactions(), getCategories(), getAllEntries(),
    getSavingsContributions(), getMomoAdvanceTransactions(), getWalletTransfers(),
  ]);
  const incomeCategories = categories.filter((category) => category.type === "income").sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <>
      <main className="flex-1 space-y-6 px-5 pb-28 pt-5">
        <header className="flex items-center gap-3">
          <Link href="/profile" aria-label="Back" className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"><ArrowLeft size={16} /></Link>
          <div><h1 className="text-xl font-semibold tracking-tight text-foreground">Loans</h1><p className="text-xs text-muted">People, businesses, organisations, banks and apps</p></div>
        </header>
        <LoanManager
          loans={loans}
          transactions={loanTransactions}
          summaries={loanSummariesById(loanTransactions)}
          categories={incomeCategories}
          balances={availableByIncomeCat(entries, savings, momo, transfers, loanTransactions)}
        />
      </main>
      <BottomNav />
    </>
  );
}
