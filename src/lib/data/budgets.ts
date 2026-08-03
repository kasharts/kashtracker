import { createClient } from "@/lib/supabase/server";
import type { Budget } from "@/lib/types";
import { throwDataAccessError } from "@/lib/observability";

export async function getBudgets(): Promise<Budget[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("budgets")
    .select("id, cat, amount");

  if (error) {
    throwDataAccessError("budgets.list", error);
  }

  return (data ?? []) as Budget[];
}

export function budgetsByCat(budgets: Budget[]): Record<string, Budget> {
  const map: Record<string, Budget> = {};
  for (const b of budgets) map[b.cat] = b;
  return map;
}
