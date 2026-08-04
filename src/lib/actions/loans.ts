"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatUGX } from "@/lib/format";
import type { LenderType, LoanTransactionKind } from "@/lib/types";

export interface LoanFormState {
  error?: string;
  message?: string;
}

const lenderTypes = new Set<LenderType>([
  "person",
  "business",
  "organization",
  "app",
  "bank",
  "other",
]);

function positiveAmount(value: FormDataEntryValue | null): number | null {
  const amount = Math.round(Number(String(value ?? "")));
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function revalidateLoanPaths() {
  revalidatePath("/");
  revalidatePath("/loans");
  revalidatePath("/stats");
  revalidatePath("/assistant");
  revalidatePath("/savings");
  revalidatePath("/transfers");
}

export async function createLoan(
  _previous: LoanFormState,
  formData: FormData
): Promise<LoanFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const lenderName = String(formData.get("lender_name") ?? "").trim();
  const lenderType = String(formData.get("lender_type") ?? "other") as LenderType;
  const amount = positiveAmount(formData.get("amount"));
  const feeRaw = Math.round(Number(String(formData.get("fee") ?? "0")));
  const linkedCat = String(formData.get("linked_cat") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  if (!lenderName) return { error: "Enter the lender name." };
  if (!lenderTypes.has(lenderType)) return { error: "Choose a valid lender type." };
  if (!amount) return { error: "Enter the amount you received." };
  if (!Number.isFinite(feeRaw) || feeRaw < 0) return { error: "Enter a valid fee." };
  if (!linkedCat) return { error: "Choose the wallet receiving this loan." };

  const { error } = await supabase.rpc("create_general_loan_atomic", {
    p_lender_name: lenderName,
    p_lender_type: lenderType,
    p_amount: amount,
    p_fee: feeRaw,
    p_date: date,
    p_due_date: String(formData.get("due_date") ?? "") || null,
    p_linked_cat: linkedCat,
    p_reference: String(formData.get("reference") ?? "").trim(),
    p_purpose: String(formData.get("purpose") ?? "").trim(),
    p_note: String(formData.get("note") ?? "").trim(),
  });
  if (error) return { error: error.message };
  revalidateLoanPaths();
  return { message: `${formatUGX(amount)} loan recorded from ${lenderName}.` };
}

export async function addLoanTransaction(
  loanId: string,
  kind: LoanTransactionKind,
  _previous: LoanFormState,
  formData: FormData
): Promise<LoanFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };
  const amount = positiveAmount(formData.get("amount"));
  if (!amount) return { error: "Enter an amount greater than 0." };
  const linkedCat = String(formData.get("linked_cat") ?? "").trim();
  if ((kind === "repayment" || kind === "disbursement") && !linkedCat) {
    return { error: `Choose the wallet ${kind === "repayment" ? "paying" : "receiving"} this.` };
  }

  const { error } = await supabase.rpc("add_general_loan_transaction_atomic", {
    p_loan_id: loanId,
    p_kind: kind,
    p_amount: amount,
    p_date: String(formData.get("date") ?? ""),
    p_linked_cat: linkedCat || null,
    p_note: String(formData.get("note") ?? "").trim(),
  });
  if (error) return { error: error.message };
  revalidateLoanPaths();
  const label = kind === "repayment" ? "repayment" : kind;
  return { message: `${formatUGX(amount)} ${label} recorded.` };
}

export async function updateLoanDetails(
  loanId: string,
  _previous: LoanFormState,
  formData: FormData
): Promise<LoanFormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };
  const lenderName = String(formData.get("lender_name") ?? "").trim();
  const lenderType = String(formData.get("lender_type") ?? "other") as LenderType;
  if (!lenderName) return { error: "Enter the lender name." };
  if (!lenderTypes.has(lenderType)) return { error: "Choose a valid lender type." };
  const { error } = await supabase.from("loans").update({
    lender_name: lenderName,
    lender_type: lenderType,
    reference: String(formData.get("reference") ?? "").trim(),
    purpose: String(formData.get("purpose") ?? "").trim(),
    due_date: String(formData.get("due_date") ?? "") || null,
  }).eq("id", loanId).eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidateLoanPaths();
  return { message: "Loan details updated." };
}
