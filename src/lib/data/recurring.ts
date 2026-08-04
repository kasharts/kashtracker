import { createClient } from "@/lib/supabase/server";
import { nextOccurrence } from "@/lib/recurring";
import type { RecurringFrequency, RecurringRule } from "@/lib/types";
import { throwDataAccessError } from "@/lib/observability";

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
  source_cat: string | null;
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
    sourceCat: row.source_cat,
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
    .select("id, type, cat, source_cat, amount, note, tag, frequency, next_run_date, active")
    .order("created_at", { ascending: false });

  if (error) {
    throwDataAccessError("recurring.list", error);
  }

  return (data ?? []).map(mapRow);
}

// Turns due recurring rules into real entries. The entry reader runs this
// check in parallel and only refetches when a rule actually created data.
export async function materializeDueRecurring(): Promise<boolean> {
  const supabase = await createClient();

  const today = todayISO();

  const { data: due, error } = await supabase
    .from("recurring_rules")
    .select("id, user_id, type, cat, source_cat, amount, note, tag, frequency, next_run_date")
    .eq("active", true)
    .lte("next_run_date", today);

  if (error) throwDataAccessError("recurring.due_list", error);
  if (!due || due.length === 0) return false;

  let changed = false;
  for (const rule of due) {
    // Keep generating entries (and advancing the date) until the rule is
    // caught up to today, in case the app wasn't opened for a while.
    let runDate = rule.next_run_date as string;
    while (runDate <= today) {
      const { error: insertError } = await supabase.from("entries").upsert(
        {
          user_id: rule.user_id,
          recurring_rule_id: rule.id,
          type: rule.type,
          cat: rule.cat,
          source_cat: rule.source_cat,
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
        if (
          insertError.code === "P0001" &&
          insertError.message.includes("would overdraw")
        ) {
          const { error: pauseError } = await supabase
            .from("recurring_rules")
            .update({ active: false })
            .eq("id", rule.id);
          if (pauseError) {
            throwDataAccessError("recurring.pause_insufficient_funds", pauseError);
          }
          break;
        }
        throwDataAccessError("recurring.materialize", insertError);
      }
      changed = true;
      runDate = nextOccurrence(runDate, rule.frequency as RecurringFrequency);
    }
    const { error: updateError } = await supabase
      .from("recurring_rules")
      .update({ next_run_date: runDate })
      .eq("id", rule.id)
      .eq("active", true);
    if (updateError) {
      throwDataAccessError("recurring.advance_date", updateError);
    }
  }
  return changed;
}
