import { createClient } from "@/lib/supabase/server";
import { nextOccurrence } from "@/lib/recurring";
import type { RecurringFrequency, RecurringRule } from "@/lib/types";

function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function mapRow(row: {
  id: string;
  type: string;
  cat: string;
  amount: number;
  note: string;
  tag: string;
  frequency: string;
  next_run_date: string;
  active: boolean;
}): RecurringRule {
  return {
    id: row.id,
    type: row.type as RecurringRule["type"],
    cat: row.cat,
    amount: row.amount,
    note: row.note,
    tag: row.tag as RecurringRule["tag"],
    frequency: row.frequency as RecurringFrequency,
    nextRunDate: row.next_run_date,
    active: row.active,
  };
}

export async function getRecurringRules(): Promise<RecurringRule[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recurring_rules")
    .select("id, type, cat, amount, note, tag, frequency, next_run_date, active")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("getRecurringRules failed:", error.message);
    return [];
  }

  return (data ?? []).map(mapRow);
}

// Turns any due recurring rule into a real entry, then advances the rule
// to its next occurrence. Called at the top of getEntries() so every page
// that reads entries naturally stays caught up — no cron job needed.
export async function materializeDueRecurring(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const today = todayISO();

  const { data: due, error } = await supabase
    .from("recurring_rules")
    .select("id, type, cat, amount, note, tag, frequency, next_run_date")
    .eq("active", true)
    .lte("next_run_date", today);

  if (error || !due || due.length === 0) return;

  for (const rule of due) {
    // Keep generating entries (and advancing the date) until the rule is
    // caught up to today, in case the app wasn't opened for a while.
    let runDate = rule.next_run_date as string;
    while (runDate <= today) {
      const { error: insertError } = await supabase.from("entries").upsert(
        {
          user_id: user.id,
          recurring_rule_id: rule.id,
          type: rule.type,
          cat: rule.cat,
          amount: rule.amount,
          note: rule.note,
          tag: rule.tag,
          date: runDate,
        },
        {
          onConflict: "recurring_rule_id,date",
          ignoreDuplicates: true,
        }
      );
      if (insertError) {
        console.error("materializeDueRecurring insert failed:", insertError.message);
        break;
      }
      runDate = nextOccurrence(runDate, rule.frequency as RecurringFrequency);
    }
    await supabase
      .from("recurring_rules")
      .update({ next_run_date: runDate })
      .eq("id", rule.id);
  }
}
