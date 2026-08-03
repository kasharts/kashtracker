create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  cat text not null,
  amount integer not null,
  note text not null default '',
  tag text not null default 'Personal' check (tag in ('Personal','Business')),
  frequency text not null check (frequency in ('weekly','monthly')),
  next_run_date date not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.recurring_rules enable row level security;

create policy "recurring_rules_select_own" on public.recurring_rules
  for select using (auth.uid() = user_id);
create policy "recurring_rules_insert_own" on public.recurring_rules
  for insert with check (auth.uid() = user_id);
create policy "recurring_rules_update_own" on public.recurring_rules
  for update using (auth.uid() = user_id);
create policy "recurring_rules_delete_own" on public.recurring_rules
  for delete using (auth.uid() = user_id);

create index if not exists recurring_rules_due_idx
  on public.recurring_rules (user_id, active, next_run_date);;
