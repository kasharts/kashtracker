"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getEntries } from "@/lib/data/entries";
import { getSavingsContributions } from "@/lib/data/savings";
import {
  getMomoAdvanceTransactions,
  momoAdvanceSummary,
} from "@/lib/data/momo-advance";
import { availableByIncomeCat } from "@/lib/data/savings";
import { formatUGX } from "@/lib/format";

export interface MomoAdvanceFormState {
  error?: string;
  message?: string;
}

async function authenticatedClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

function parseAmount(formData: FormData) {
  const amount = Math.round(Number(String(formData.get("amount") ?? "")));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

export async function takeMomoAdvance(
  _prev: MomoAdvanceFormState,
  formData: FormData
): Promise<MomoAdvanceFormState> {
  const { supabase, user } = await authenticatedClient();
  if (!user) return { error: "You need to be signed in." };

  const amount = parseAmount(formData);
  if (!amount) return { error: "Enter an amount greater than 0." };

  const date = String(
    formData.get("date") ?? new Date().toISOString().slice(0, 10)
  );
  const note = String(formData.get("note") ?? "").trim();

  const { error } = await supabase.from("momo_advance_transactions").insert({
    user_id: user.id,
    kind: "advance",
    amount,
    date,
    note: note || "MoMo Advance received",
  });

  if (error) return { error: error.message };
  revalidateMomoPaths();
  return { message: `${formatUGX(amount)} added to available cash.` };
}

export async function addMomoAdvanceFee(
  _prev: MomoAdvanceFormState,
  formData: FormData
): Promise<MomoAdvanceFormState> {
  const { supabase, user } = await authenticatedClient();
  if (!user) return { error: "You need to be signed in." };

  const amount = parseAmount(formData);
  if (!amount) return { error: "Enter a fee greater than 0." };

  const date = String(
    formData.get("date") ?? new Date().toISOString().slice(0, 10)
  );

  const { error } = await supabase.from("momo_advance_transactions").insert({
    user_id: user.id,
    kind: "fee",
    amount,
    date,
    note: String(formData.get("note") ?? "").trim() || "MoMo Advance fee",
  });

  if (error) return { error: error.message };
  revalidateMomoPaths();
  return { message: `${formatUGX(amount)} fee added to the balance owed.` };
}

export async function makeMomoRepayment(
  _prev: MomoAdvanceFormState,
  formData: FormData
): Promise<MomoAdvanceFormState> {
  const { supabase, user } = await authenticatedClient();
  if (!user) return { error: "You need to be signed in." };

  const amount = parseAmount(formData);
  if (!amount) return { error: "Enter an amount greater than 0." };

  const linkedCat = String(formData.get("linked_cat") ?? "").trim();
  if (!linkedCat) return { error: "Choose the income wallet paying this." };

  const [transactions, entries, savings] = await Promise.all([
    getMomoAdvanceTransactions(),
    getEntries(2000),
    getSavingsContributions(),
  ]);
  const summary = momoAdvanceSummary(transactions);
  if (amount > summary.outstanding) {
    return {
      error: `Only ${formatUGX(summary.outstanding)} is currently owed.`,
    };
  }

  const wallets = availableByIncomeCat(entries, savings, transactions);
  const available = wallets[linkedCat] ?? 0;
  if (amount > available) {
    return { error: `Only ${formatUGX(available)} is in that wallet.` };
  }

  const date = String(
    formData.get("date") ?? new Date().toISOString().slice(0, 10)
  );
  const { error } = await supabase.from("momo_advance_transactions").insert({
    user_id: user.id,
    kind: "repayment",
    amount,
    date,
    linked_cat: linkedCat,
    note:
      String(formData.get("note") ?? "").trim() ||
      "Manual MoMo Advance repayment",
  });

  if (error) return { error: error.message };
  revalidateMomoPaths();
  return { message: `${formatUGX(amount)} repayment recorded.` };
}

function revalidateMomoPaths() {
  revalidatePath("/");
  revalidatePath("/stats");
  revalidatePath("/assistant");
  revalidatePath("/savings");
  revalidatePath("/momo-advance");
}
