"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getEntries } from "@/lib/data/entries";
import {
  getSavingsContributions,
  availableByIncomeCat,
} from "@/lib/data/savings";
import { formatUGX } from "@/lib/format";
import { getMomoAdvanceTransactions } from "@/lib/data/momo-advance";

export interface SavingsFormState {
  error?: string;
}

export async function createGoal(
  _prev: SavingsFormState,
  formData: FormData
): Promise<SavingsFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const name = String(formData.get("name") ?? "").trim();
  const targetAmountRaw = String(formData.get("target_amount") ?? "");
  const targetDate = String(formData.get("target_date") ?? "").trim();

  if (!name) return { error: "Give the goal a name." };

  const targetAmount = Number(targetAmountRaw);
  if (!targetAmount || targetAmount <= 0) {
    return { error: "Enter a target amount greater than 0." };
  }

  const { error } = await supabase.from("savings_goals").insert({
    user_id: user.id,
    name,
    target_amount: Math.round(targetAmount),
    target_date: targetDate || null,
  });

  if (error) return { error: error.message };

  revalidatePath("/savings");
  return {};
}

export async function deleteGoal(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/savings");
  return {};
}

export async function addContribution(
  goalId: string,
  _prev: SavingsFormState,
  formData: FormData
): Promise<SavingsFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const amountRaw = String(formData.get("amount") ?? "");
  const kind = String(formData.get("kind") ?? "deposit");
  const note = String(formData.get("note") ?? "");
  const date = String(
    formData.get("date") ?? new Date().toISOString().slice(0, 10)
  );
  const linkedCat = String(formData.get("linked_cat") ?? "").trim();

  const rawAmount = Number(amountRaw);
  if (!rawAmount || rawAmount <= 0) {
    return { error: "Enter an amount greater than 0." };
  }

  if (!linkedCat) {
    return {
      error:
        kind === "withdraw"
          ? "Choose which category this withdrawal is for."
          : "Choose which income category this deposit is coming from.",
    };
  }

  const roundedAmount = Math.round(rawAmount);

  const { data: goal, error: goalError } = await supabase
    .from("savings_goals")
    .select("id")
    .eq("id", goalId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (goalError) return { error: goalError.message };
  if (!goal) return { error: "Savings goal not found." };

  if (kind === "deposit") {
    // Hard cap: can't deposit more than this income category has ever
    // earned minus what's already been saved out of it.
    const [entries, contributions, momoTransactions] = await Promise.all([
      getEntries(2000),
      getSavingsContributions(),
      getMomoAdvanceTransactions(),
    ]);
    const available =
      availableByIncomeCat(entries, contributions, momoTransactions)[
        linkedCat
      ] ?? 0;
    if (roundedAmount > available) {
      return {
        error: `Only ${formatUGX(available)} available in that category.`,
      };
    }
  } else {
    // Can't withdraw more than the goal currently holds.
    const { data: existing } = await supabase
      .from("savings_contributions")
      .select("amount")
      .eq("goal_id", goalId)
      .eq("user_id", user.id);
    const saved = (existing ?? []).reduce((s, c) => s + c.amount, 0);
    if (roundedAmount > saved) {
      return { error: `This goal only holds ${formatUGX(saved)}.` };
    }
  }

  const amount = kind === "withdraw" ? -roundedAmount : roundedAmount;

  const { error } = await supabase.from("savings_contributions").insert({
    user_id: user.id,
    goal_id: goalId,
    amount,
    note,
    date,
    linked_cat: linkedCat,
  });

  if (error) return { error: error.message };

  revalidatePath("/savings");
  revalidatePath("/budgets");
  return {};
}

export async function deleteContribution(
  id: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const { error } = await supabase
    .from("savings_contributions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/savings");
  return {};
}
