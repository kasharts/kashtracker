"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { EntryType } from "@/lib/types";

export interface CategoryFormState {
  error?: string;
}

function slugify(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

export async function addCategory(
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const type = String(formData.get("type") ?? "expense") as EntryType;
  const label = String(formData.get("label") ?? "").trim();
  const icon = String(formData.get("icon") ?? "MoreHorizontal");
  const color = String(formData.get("color") ?? "#8A8B93");

  if (!label) return { error: "Give the category a name." };

  const key = slugify(label);
  if (!key) return { error: "That name won't work — try letters or numbers." };

  const { count } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("type", type);

  const { error } = await supabase.from("categories").insert({
    user_id: user.id,
    type,
    key,
    label,
    icon,
    color,
    sort_order: count ?? 99,
  });

  if (error) {
    return {
      error: error.code === "23505" ? "You already have a category like that." : error.message,
    };
  }

  revalidatePath("/categories");
  revalidatePath("/add");
  return {};
}

export async function updateCategory(
  id: string,
  _prev: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const label = String(formData.get("label") ?? "").trim();
  const icon = String(formData.get("icon") ?? "MoreHorizontal");
  const color = String(formData.get("color") ?? "#8A8B93");

  if (!label) return { error: "Give the category a name." };

  const { error } = await supabase
    .from("categories")
    .update({ label, icon, color })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/categories");
  revalidatePath("/");
  revalidatePath("/history");
  revalidatePath("/stats");
  return {};
}

export async function deleteCategory(
  id: string
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "You need to be signed in." };

  const { data: category } = await supabase
    .from("categories")
    .select("type, key")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!category) return { error: "Category not found." };

  const { count } = await supabase
    .from("entries")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("type", category.type)
    .eq("cat", category.key);

  if (count && count > 0) {
    return {
      error: `${count} ${count === 1 ? "entry uses" : "entries use"} this category. Move them first.`,
    };
  }

  if (category.type === "income") {
    const { count: fundedExpenseCount } = await supabase
      .from("entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("type", "expense")
      .eq("source_cat", category.key);

    if (fundedExpenseCount && fundedExpenseCount > 0) {
      return {
        error: `${fundedExpenseCount} ${fundedExpenseCount === 1 ? "expense is" : "expenses are"} paid from this wallet. Move them first.`,
      };
    }

    const [{ count: sentTransferCount }, { count: receivedTransferCount }] =
      await Promise.all([
        supabase
          .from("wallet_transfers")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("from_cat", category.key),
        supabase
          .from("wallet_transfers")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("to_cat", category.key),
      ]);
    const transferCount = (sentTransferCount ?? 0) + (receivedTransferCount ?? 0);
    if (transferCount > 0) {
      return {
        error: `${transferCount} ${transferCount === 1 ? "transfer uses" : "transfers use"} this wallet. Keep it for accurate history.`,
      };
    }


    const { count: loanTransactionCount } = await supabase
      .from("loan_transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("linked_cat", category.key);
    if (loanTransactionCount && loanTransactionCount > 0) {
      return {
        error: `${loanTransactionCount} ${loanTransactionCount === 1 ? "loan transaction uses" : "loan transactions use"} this wallet. Keep it for accurate history.`,
      };
    }

    const { count: billWalletCount } = await supabase.from("bills")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("source_cat", category.key);
    if (billWalletCount && billWalletCount > 0) {
      return { error: `${billWalletCount} ${billWalletCount === 1 ? "bill uses" : "bills use"} this wallet. Move them first.` };
    }
  } else {
    const { count: billCategoryCount } = await supabase.from("bills")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id).eq("cat", category.key);
    if (billCategoryCount && billCategoryCount > 0) {
      return { error: `${billCategoryCount} ${billCategoryCount === 1 ? "bill uses" : "bills use"} this category. Move them first.` };
    }
  }

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/categories");
  revalidatePath("/add");
  return {};
}
