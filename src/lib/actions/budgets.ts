"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setBudget(
  cat: string,
  amount: number
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  if (!amount || amount <= 0) {
    return { error: "Enter a budget greater than 0." };
  }

  const { error } = await supabase
    .from("budgets")
    .upsert(
      { user_id: user.id, cat, amount: Math.round(amount) },
      { onConflict: "user_id,cat" }
    );

  if (error) return { error: error.message };

  revalidatePath("/budgets");
  revalidatePath("/stats");
  return {};
}

export async function deleteBudget(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/budgets");
  revalidatePath("/stats");
  return {};
}
