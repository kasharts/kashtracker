import { createClient } from "@/lib/supabase/server";
import type {
  Entry,
  MomoAdvanceTransaction,
  SavingsGoal,
  SavingsContribution,
  WalletTransfer,
  LoanTransaction,
} from "@/lib/types";
import { momoRepaymentsByIncomeCat } from "@/lib/data/momo-advance";
import { throwDataAccessError } from "@/lib/observability";
import { loanWalletMovementByCat } from "@/lib/data/loans";

function mapGoal(row: {
  id: string;
  name: string;
  target_amount: number;
  target_date: string | null;
}): SavingsGoal {
  return {
    id: row.id,
    name: row.name,
    targetAmount: row.target_amount,
    targetDate: row.target_date,
  };
}

function mapContribution(row: {
  id: string;
  goal_id: string;
  amount: number;
  note: string;
  date: string;
  linked_cat: string | null;
}): SavingsContribution {
  return {
    id: row.id,
    goalId: row.goal_id,
    amount: row.amount,
    note: row.note,
    date: row.date,
    linkedCat: row.linked_cat,
  };
}

export async function getSavingsGoals(): Promise<SavingsGoal[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("savings_goals")
    .select("id, name, target_amount, target_date")
    .order("created_at", { ascending: false });

  if (error) {
    throwDataAccessError("savings.goals_list", error);
  }

  return (data ?? []).map(mapGoal);
}

export async function getSavingsContributions(): Promise<SavingsContribution[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("savings_contributions")
    .select("id, goal_id, amount, note, date, linked_cat")
    .order("date", { ascending: false });

  if (error) {
    throwDataAccessError("savings.contributions_list", error);
  }

  return (data ?? []).map(mapContribution);
}

// All-time available balance per income category key: everything ever
// earned in that category, minus everything ever deposited to savings out
// of it. Withdrawals don't add back to this — once money leaves an income
// category into savings, spending it back out (earmarked at an expense
// category) doesn't restore the income category's headroom.
export function availableByIncomeCat(
  entries: Entry[],
  contributions: SavingsContribution[],
  momoTransactions: MomoAdvanceTransaction[] = [],
  transfers: WalletTransfer[] = [],
  loanTransactions: LoanTransaction[] = []
): Record<string, number> {
  const walletFundingStartedAt = "2026-08-04T00:00:00.000Z";
  const earned: Record<string, number> = {};
  for (const e of entries) {
    if (e.type === "income") {
      earned[e.cat] = (earned[e.cat] ?? 0) + e.amount;
    } else if (
      e.sourceCat &&
      (!e.createdAt || e.createdAt >= walletFundingStartedAt)
    ) {
      earned[e.sourceCat] = (earned[e.sourceCat] ?? 0) - e.amount;
    }
  }

  const saved: Record<string, number> = {};
  for (const c of contributions) {
    if (c.amount <= 0 || !c.linkedCat) continue; // deposits only
    saved[c.linkedCat] = (saved[c.linkedCat] ?? 0) + c.amount;
  }

  const available: Record<string, number> = {};
  const loanRepayments = momoRepaymentsByIncomeCat(momoTransactions);
  const transferredOut: Record<string, number> = {};
  const transferredIn: Record<string, number> = {};
  const loanMovement = loanWalletMovementByCat(loanTransactions);
  for (const transfer of transfers) {
    transferredOut[transfer.fromCat] =
      (transferredOut[transfer.fromCat] ?? 0) + transfer.amount;
    transferredIn[transfer.toCat] =
      (transferredIn[transfer.toCat] ?? 0) + transfer.amount;
  }
  for (const key of Object.keys(transferredIn)) {
    if (!(key in earned)) earned[key] = 0;
  }
  for (const key of Object.keys(loanMovement)) {
    if (!(key in earned)) earned[key] = 0;
  }
  for (const key of Object.keys(earned)) {
    available[key] =
      earned[key] - (saved[key] ?? 0) - (loanRepayments[key] ?? 0);
    available[key] +=
      (transferredIn[key] ?? 0) - (transferredOut[key] ?? 0);
    available[key] += loanMovement[key] ?? 0;
    available[key] = Math.max(available[key], 0);
  }
  return available;
}

// This month's withdrawals grouped by the expense category they're
// earmarked for. Used to offset that category's budget spend — money
// already covered by savings shouldn't also eat into a fresh-income budget.
export function withdrawalsThisMonthByExpenseCat(
  contributions: SavingsContribution[],
  isThisMonth: (iso: string) => boolean
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const c of contributions) {
    if (c.amount >= 0 || !c.linkedCat || !isThisMonth(c.date)) continue; // withdrawals only
    totals[c.linkedCat] = (totals[c.linkedCat] ?? 0) + Math.abs(c.amount);
  }
  return totals;
}

export function totalsByGoal(
  contributions: SavingsContribution[]
): Record<string, number> {
  const map: Record<string, number> = {};
  for (const c of contributions) {
    map[c.goalId] = (map[c.goalId] ?? 0) + c.amount;
  }
  return map;
}
