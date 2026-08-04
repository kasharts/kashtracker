import { notFound } from "next/navigation";
import { getEntry } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getReceiptUrl } from "@/lib/data/receipts";
import { EditEntryForm } from "@/components/EditEntryForm";
import { getAllEntries } from "@/lib/data/entries";
import { getSavingsContributions, availableByIncomeCat } from "@/lib/data/savings";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";
import { getWalletTransfers } from "@/lib/data/transfers";
import { getLoanTransactions } from "@/lib/data/loans";

export default async function EditEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [entry, categories, entries, savings, momo, transfers, loans] = await Promise.all([
    getEntry(id),
    getCategories(),
    getAllEntries(),
    getSavingsContributions(),
    getMomoAdvanceTransactions(),
    getWalletTransfers(),
    getLoanTransactions(),
  ]);

  if (!entry) notFound();

  const receiptUrl = entry.receiptPath
    ? await getReceiptUrl(entry.receiptPath)
    : null;

  return (
    <EditEntryForm
      entry={entry}
      categories={categories}
      receiptUrl={receiptUrl}
      walletByCat={availableByIncomeCat(entries, savings, momo, transfers, loans)}
    />
  );
}
