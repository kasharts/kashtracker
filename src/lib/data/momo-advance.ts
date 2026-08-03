import { createClient } from "@/lib/supabase/server";
import type { MomoAdvanceTransaction } from "@/lib/types";
import { throwDataAccessError } from "@/lib/observability";

function mapRow(row: {
  id: string;
  kind: string;
  amount: number;
  date: string;
  note: string;
  linked_cat: string | null;
  source_entry_id: string | null;
}): MomoAdvanceTransaction {
  return {
    id: row.id,
    kind: row.kind as MomoAdvanceTransaction["kind"],
    amount: row.amount,
    date: row.date,
    note: row.note,
    linkedCat: row.linked_cat,
    sourceEntryId: row.source_entry_id,
  };
}

export async function getMomoAdvanceTransactions(): Promise<
  MomoAdvanceTransaction[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("momo_advance_transactions")
    .select("id, kind, amount, date, note, linked_cat, source_entry_id")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throwDataAccessError("momo_advance.list", error);
  }

  return (data ?? []).map(mapRow);
}

export function momoAdvanceSummary(transactions: MomoAdvanceTransaction[]) {
  let borrowed = 0;
  let repaid = 0;
  let fees = 0;

  for (const transaction of transactions) {
    if (transaction.kind === "advance") borrowed += transaction.amount;
    if (transaction.kind === "repayment") repaid += transaction.amount;
    if (transaction.kind === "fee") fees += transaction.amount;
  }

  const totalDebtCreated = borrowed + fees;
  const outstanding = Math.max(totalDebtCreated - repaid, 0);
  const repaymentPct =
    totalDebtCreated > 0
      ? Math.min(Math.round((repaid / totalDebtCreated) * 100), 100)
      : 0;

  return {
    borrowed,
    repaid,
    fees,
    outstanding,
    repaymentPct,
    cashImpact: borrowed - repaid,
  };
}

export function momoRepaymentsByIncomeCat(
  transactions: MomoAdvanceTransaction[]
): Record<string, number> {
  const repayments: Record<string, number> = {};
  for (const transaction of transactions) {
    if (transaction.kind !== "repayment" || !transaction.linkedCat) continue;
    repayments[transaction.linkedCat] =
      (repayments[transaction.linkedCat] ?? 0) + transaction.amount;
  }
  return repayments;
}
