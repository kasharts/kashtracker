import { createClient } from "@/lib/supabase/server";
import { materializeDueRecurring } from "@/lib/data/recurring";
import type { Entry } from "@/lib/types";
import { throwDataAccessError } from "@/lib/observability";

const ENTRY_COLUMNS =
  "id, type, cat, source_cat, amount, note, tag, date, receipt_path, recurring_rule_id, created_at";
const ENTRY_PAGE_SIZE = 1000;

function mapRow(row: {
  id: string;
  type: string;
  cat: string;
  source_cat: string | null;
  amount: number;
  note: string;
  tag: string;
  date: string;
  receipt_path: string | null;
  recurring_rule_id: string | null;
  created_at: string;
}): Entry {
  return {
    id: row.id,
    type: row.type as Entry["type"],
    cat: row.cat,
    sourceCat: row.source_cat,
    amount: row.amount,
    note: row.note,
    tag: row.tag as Entry["tag"],
    date: row.date,
    receiptPath: row.receipt_path,
    recurringRuleId: row.recurring_rule_id,
    createdAt: row.created_at,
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
    throwDataAccessError("entries.list", error);
  }

  return (data ?? []).map(mapRow);
}

// Fetches the complete active ledger in bounded pages. Supabase projects
// commonly cap a single response at 1,000 rows, so calculations must not rely
// on one large `.limit()` call or they silently become inaccurate over time.
export async function getAllEntries(): Promise<Entry[]> {
  const supabase = await createClient();
  await materializeDueRecurring();

  const entries: Entry[] = [];
  for (let offset = 0; ; offset += ENTRY_PAGE_SIZE) {
    const { data, error } = await supabase
      .from("entries")
      .select(ENTRY_COLUMNS)
      .is("deleted_at", null)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(offset, offset + ENTRY_PAGE_SIZE - 1);

    if (error) {
      throwDataAccessError("entries.list_all", error);
    }

    const page = data ?? [];
    entries.push(...page.map(mapRow));
    if (page.length < ENTRY_PAGE_SIZE) break;
  }

  return entries;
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
    throwDataAccessError("entries.get", error);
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
