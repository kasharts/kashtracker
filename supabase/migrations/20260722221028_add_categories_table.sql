create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  key text not null,
  label text not null,
  icon text not null default 'MoreHorizontal',
  color text not null default '#8A8B93',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, type, key)
);

create index categories_user_id_idx on public.categories (user_id, type);

alter table public.categories enable row level security;

create policy "Users can view their own categories"
  on public.categories for select
  using (auth.uid() = user_id);

create policy "Users can insert their own categories"
  on public.categories for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own categories"
  on public.categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own categories"
  on public.categories for delete
  using (auth.uid() = user_id);

-- Categories are now dynamic per-user, so the old fixed-enum check on
-- entries.cat no longer applies.
alter table public.entries drop constraint if exists entries_cat_matches_type;;
