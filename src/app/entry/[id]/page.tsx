import { notFound } from "next/navigation";
import { getEntry } from "@/lib/data/entries";
import { getCategories } from "@/lib/data/categories";
import { getReceiptUrl } from "@/lib/data/receipts";
import { EditEntryForm } from "@/components/EditEntryForm";

export default async function EditEntryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [entry, categories] = await Promise.all([
    getEntry(id),
    getCategories(),
  ]);

  if (!entry) notFound();

  const receiptUrl = entry.receiptPath
    ? await getReceiptUrl(entry.receiptPath)
    : null;

  return (
    <EditEntryForm entry={entry} categories={categories} receiptUrl={receiptUrl} />
  );
}
