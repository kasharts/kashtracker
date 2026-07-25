import { MoreHorizontal } from "lucide-react";
import { getIcon } from "@/lib/icons";
import type { Category, Entry } from "@/lib/types";

export interface CategoryMeta {
  label: string;
  icon: typeof MoreHorizontal;
  color: string;
}

const FALLBACK: CategoryMeta = {
  label: "Other",
  icon: MoreHorizontal,
  color: "#8A8B93",
};

/**
 * Looks up display info for an entry's category from the user's live
 * categories list (see src/lib/data/categories.ts#categoriesByTypeKey).
 * Falls back gracefully if the category was since deleted.
 */
export function categoryMeta(
  entry: Pick<Entry, "type" | "cat">,
  categoriesByTypeKey: Record<string, Category>
): CategoryMeta {
  const match = categoriesByTypeKey[`${entry.type}:${entry.cat}`];
  if (!match) return FALLBACK;
  return { label: match.label, icon: getIcon(match.icon), color: match.color };
}
