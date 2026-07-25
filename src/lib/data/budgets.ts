import { createClient } from "@/lib/supabase/server";
import type { Budget } from "@/lib/types";

export async function getBudgets(): Promise<Budget[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("budgets")
    .select("id, cat, amount");

  if (error) {
    console.error("getBudgets failed:", error.message);
    return [];
  }

  return (data ?? []) as Budget[];
}

export function budgetsByCat(budgets: Budget[]): Record<string, Budget> {
  const map: Record<string, Budget> = {};
  for (const b of budgets) map[b.cat] = b;
  return map;
}
