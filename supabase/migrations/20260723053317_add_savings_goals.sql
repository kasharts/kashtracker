create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount integer not null check (target_amount > 0),
  target_date date,
  created_at timestamptz not null default now()
);

alter table public.savings_goals enable row level security;

drop policy if exists "Users can view own savings goals" on public.savings_goals;
create policy "Users can view own savings goals"
  on public.savings_goals for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own savings goals" on public.savings_goals;
create policy "Users can insert own savings goals"
  on public.savings_goals for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own savings goals" on public.savings_goals;
create policy "Users can update own savings goals"
  on public.savings_goals for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own savings goals" on public.savings_goals;
create policy "Users can delete own savings goals"
  on public.savings_goals for delete
  using (auth.uid() = user_id);

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount integer not null,
  note text not null default '',
  date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.savings_contributions enable row level security;

drop policy if exists "Users can view own savings contributions" on public.savings_contributions;
create policy "Users can view own savings contributions"
  on public.savings_contributions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own savings contributions" on public.savings_contributions;
create policy "Users can insert own savings contributions"
  on public.savings_contributions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own savings contributions" on public.savings_contributions;
create policy "Users can delete own savings contributions"
  on public.savings_contributions for delete
  using (auth.uid() = user_id);

create index if not exists savings_contributions_goal_id_idx
  on public.savings_contributions (goal_id);
;
