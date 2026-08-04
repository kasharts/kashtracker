import { createClient } from "@/lib/supabase/server";
import { throwDataAccessError } from "@/lib/observability";
import type { WalletTransfer } from "@/lib/types";

export async function getWalletTransfers(): Promise<WalletTransfer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallet_transfers")
    .select("id, from_cat, to_cat, amount, date, note")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throwDataAccessError("wallet_transfers.list", error);
  return (data ?? []).map((row) => ({
    id: row.id,
    fromCat: row.from_cat,
    toCat: row.to_cat,
    amount: row.amount,
    date: row.date,
    note: row.note,
  }));
}
