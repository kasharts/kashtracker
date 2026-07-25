import { createClient } from "@/lib/supabase/server";
import { materializeDueRecurring } from "@/lib/data/recurring";
import type { Entry } from "@/lib/types";

const ENTRY_COLUMNS = "id, type, cat, amount, note, tag, date, receipt_path";

function mapRow(row: {
  id: string;
  type: string;
  cat: string;
  amount: number;
  note: string;
  tag: string;
  date: string;
  receipt_path: string | null;
}): Entry {
  return {
    id: row.id,
    type: row.type as Entry["type"],
    cat: row.cat,
    amount: row.amount,
    note: row.note,
    tag: row.tag as Entry["tag"],
    date: row.date,
    receiptPath: row.receipt_path,
  };
}

// RLS scopes every query to the signed-in user automatically, so no
// explicit user_id filter is needed here.
export async function getEntries(limit = 500): Promise<Entry[]> {
  const supabase = await createClient();
  const readEntries = () =>
    supabase
      .from("entries")
      .select(ENTRY_COLUMNS)
      .is("deleted_at", null)
      .order("date", { ascending: false })
      .limit(limit);

  const [initialEntries, recurringChanged] = await Promise.all([
    readEntries(),
    materializeDueRecurring(),
  ]);
  let { data, error } = initialEntries;

  if (recurringChanged) {
    const refreshed = await readEntries();
    data = refreshed.data;
    error = refreshed.error;
  }

  if (error) {
    console.error("getEntries failed:", error.message);
    return [];
  }

  return (data ?? []).map(mapRow);
}

export async function getEntry(id: string): Promise<Entry | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select(ENTRY_COLUMNS)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    console.error("getEntry failed:", error.message);
    return null;
  }

  return data ? mapRow(data) : null;
}

export function isThisMonth(iso: string, today = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth()
  );
}
