import { getCategories } from "@/lib/data/categories";
import { AddEntryForm } from "@/components/AddEntryForm";
import { getAllEntries } from "@/lib/data/entries";
import { getSavingsContributions, availableByIncomeCat } from "@/lib/data/savings";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";

export default async function AddEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const { type } = await searchParams;
  const [categories, entries, savings, momo, transfers, loans] = await Promise.all([
    getCategories(),
    getAllEntries(),
    getSavingsContributions(),
    getMomoAdvanceTransactions(),
    getWalletTransfers(),
    getLoanTransactions(),
  ]);
  return (
    <AddEntryForm
      categories={categories}
      initialType={type === "income" ? "income" : "expense"}
      walletByCat={availableByIncomeCat(entries, savings, momo, transfers, loans)}
    />
  );
}
