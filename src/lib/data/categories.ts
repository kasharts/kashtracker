import { createClient } from "@/lib/supabase/server";
import type { Category, EntryType } from "@/lib/types";
import { throwDataAccessError } from "@/lib/observability";

interface DefaultCategorySeed {
  type: EntryType;
  key: string;
  label: string;
  icon: string;
  color: string;
  sortOrder: number;
}

// Seeded once per user, the first time getCategories() runs and finds none.
// After that, everything is fully user-editable via /categories.
export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  { type: "income", key: "dbb", label: "DBB Salary", icon: "Briefcase", color: "#2FA98C", sortOrder: 0 },
  { type: "income", key: "kasharts", label: "Kash Arts", icon: "Palette", color: "#2FA98C", sortOrder: 1 },
  { type: "income", key: "other", label: "Other Income", icon: "PiggyBank", color: "#2FA98C", sortOrder: 2 },
  { type: "expense", key: "food", label: "Food", icon: "UtensilsCrossed", color: "#E1553F", sortOrder: 0 },
  { type: "expense", key: "transport", label: "Transport", icon: "Car", color: "#E1553F", sortOrder: 1 },
  { type: "expense", key: "bills", label: "Bills", icon: "Receipt", color: "#E1553F", sortOrder: 2 },
  { type: "expense", key: "business", label: "Business", icon: "Briefcase", color: "#5B6EE8", sortOrder: 3 },
  { type: "expense", key: "momo", label: "Mobile Money", icon: "Smartphone", color: "#E1553F", sortOrder: 4 },
  { type: "expense", key: "other", label: "Other", icon: "MoreHorizontal", color: "#E1553F", sortOrder: 5 },
];

function mapRow(row: {
  id: string;
  type: string;
  key: string;
  label: string;
  icon: string;
  color: string;
  sort_order: number;
}): Category {
  return {
    id: row.id,
    type: row.type as EntryType,
    key: row.key,
    label: row.label,
    icon: row.icon,
    color: row.color,
    sortOrder: row.sort_order,
  };
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("categories")
    .select("id, type, key, label, icon, color, sort_order")
    .order("type", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    throwDataAccessError("categories.list", error);
  }

  if (data && data.length > 0) {
    return data.map(mapRow);
  }

  // First time this user has ever needed categories — seed the defaults.
  const { data: seeded, error: seedError } = await supabase
    .from("categories")
    .insert(
      DEFAULT_CATEGORIES.map((c) => ({
        user_id: user.id,
        type: c.type,
        key: c.key,
        label: c.label,
        icon: c.icon,
        color: c.color,
        sort_order: c.sortOrder,
      }))
    )
    .select("id, type, key, label, icon, color, sort_order");

  if (seedError) {
    throwDataAccessError("categories.seed", seedError);
  }

  return (seeded ?? []).map(mapRow);
}

/** Keyed by "type:key" for O(1) lookups when rendering entries. */
export function categoriesByTypeKey(
  categories: Category[]
): Record<string, Category> {
  const map: Record<string, Category> = {};
  for (const c of categories) {
    map[`${c.type}:${c.key}`] = c;
  }
  return map;
}
