import { createClient } from "@/lib/supabase/server";
import { throwDataAccessError } from "@/lib/observability";
import type { Loan, LoanSummary, LoanTransaction } from "@/lib/types";

function mapLoan(row: {
  id: string;
  lender_name: string;
  lender_type: Loan["lenderType"];
  reference: string;
  purpose: string;
  due_date: string | null;
  archived_at: string | null;
}): Loan {
  return {
    id: row.id,
    lenderName: row.lender_name,
    lenderType: row.lender_type,
    reference: row.reference,
    purpose: row.purpose,
    dueDate: row.due_date,
    archivedAt: row.archived_at,
  };
}

function mapTransaction(row: {
  id: string;
  loan_id: string;
  kind: LoanTransaction["kind"];
  amount: number;
  date: string;
  linked_cat: string | null;
  note: string;
}): LoanTransaction {
  return {
    id: row.id,
    loanId: row.loan_id,
    kind: row.kind,
    amount: row.amount,
    date: row.date,
    linkedCat: row.linked_cat,
    note: row.note,
  };
}

export async function getLoans(): Promise<Loan[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("loans")
    .select("id, lender_name, lender_type, reference, purpose, due_date, archived_at")
    .order("created_at", { ascending: false });
  if (error) throwDataAccessError("loans.list", error);
  return (data ?? []).map(mapLoan);
}

export async function getLoanTransactions(): Promise<LoanTransaction[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("loan_transactions")
    .select("id, loan_id, kind, amount, date, linked_cat, note")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throwDataAccessError("loans.transactions_list", error);
  return (data ?? []).map(mapTransaction);
}

export function loanSummary(transactions: LoanTransaction[]): LoanSummary {
  let borrowed = 0;
  let charges = 0;
  let repaid = 0;
  for (const transaction of transactions) {
    if (transaction.kind === "disbursement") borrowed += transaction.amount;
    if (transaction.kind === "interest" || transaction.kind === "fee") {
      charges += transaction.amount;
    }
    if (transaction.kind === "repayment") repaid += transaction.amount;
  }
  return {
    borrowed,
    charges,
    repaid,
    outstanding: Math.max(borrowed + charges - repaid, 0),
    cashImpact: borrowed - repaid,
  };
}

export function loanSummariesById(
  transactions: LoanTransaction[]
): Record<string, LoanSummary> {
  const grouped: Record<string, LoanTransaction[]> = {};
  for (const transaction of transactions) {
    (grouped[transaction.loanId] ??= []).push(transaction);
  }
  return Object.fromEntries(
    Object.entries(grouped).map(([loanId, rows]) => [loanId, loanSummary(rows)])
  );
}

export function loanWalletMovementByCat(
  transactions: LoanTransaction[]
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const transaction of transactions) {
    if (!transaction.linkedCat) continue;
    const direction = transaction.kind === "disbursement" ? 1 : transaction.kind === "repayment" ? -1 : 0;
    totals[transaction.linkedCat] =
      (totals[transaction.linkedCat] ?? 0) + direction * transaction.amount;
  }
  return totals;
}
