-- Recurring materialization may be triggered by concurrent page requests.
-- Identify each generated occurrence and let Postgres reject duplicates.
alter table public.entries
  add column if not exists recurring_rule_id uuid
  references public.recurring_rules(id) on delete set null;

create unique index if not exists entries_recurring_occurrence_unique
  on public.entries (recurring_rule_id, date)
  where recurring_rule_id is not null;
