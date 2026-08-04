"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatUGX } from "@/lib/format";

export interface TransferFormState {
  error?: string;
  message?: string;
}

export async function createWalletTransfer(
  _previous: TransferFormState,
  formData: FormData
): Promise<TransferFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const fromCat = String(formData.get("from_cat") ?? "").trim();
  const toCat = String(formData.get("to_cat") ?? "").trim();
  const amount = Math.round(Number(formData.get("amount")));
  const date = String(formData.get("date") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!fromCat || !toCat) return { error: "Choose both wallets." };
  if (fromCat === toCat) return { error: "Choose two different wallets." };
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Enter an amount greater than 0." };
  }

  const { error } = await supabase.rpc("create_wallet_transfer_atomic", {
    p_from_cat: fromCat,
    p_to_cat: toCat,
    p_amount: amount,
    p_date: date,
    p_note: note,
  });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  return { message: `${formatUGX(amount)} transferred successfully.` };
}
