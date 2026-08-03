-- Foundational Kash Tracker schema.
-- This migration intentionally precedes the recurring-idempotency and
-- MoMo Advance migrations so a fresh Supabase project can be recreated
-- entirely from version-controlled SQL.

create extension if not exists pgcrypto;

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  cat text not null check (length(btrim(cat)) > 0),
  amount bigint not null check (amount > 0),
  note text not null default '',
  tag text not null default 'Personal' check (tag in ('Personal', 'Business')),
  date date not null default current_date,
  receipt_path text,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists entries_user_date_idx
  on public.entries (user_id, date desc, created_at desc);
create index if not exists entries_user_active_idx
  on public.entries (user_id, date desc)
  where deleted_at is null;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  key text not null check (length(btrim(key)) > 0),
  label text not null check (length(btrim(label)) > 0),
  icon text not null default 'MoreHorizontal',
  color text not null default '#8A8B93',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, type, key)
);

create index if not exists categories_user_sort_idx
  on public.categories (user_id, type, sort_order);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cat text not null check (length(btrim(cat)) > 0),
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, cat)
);

create table if not exists public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  cat text not null check (length(btrim(cat)) > 0),
  amount bigint not null check (amount > 0),
  note text not null default '',
  tag text not null default 'Personal' check (tag in ('Personal', 'Business')),
  frequency text not null check (frequency in ('weekly', 'monthly')),
  next_run_date date not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists recurring_rules_due_idx
  on public.recurring_rules (user_id, next_run_date)
  where active = true;

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  target_amount bigint not null check (target_amount > 0),
  target_date date,
  created_at timestamptz not null default now()
);

create index if not exists savings_goals_user_created_idx
  on public.savings_goals (user_id, created_at desc);

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  note text not null default '',
  date date not null default current_date,
  linked_cat text,
  created_at timestamptz not null default now()
);

create index if not exists savings_contributions_user_date_idx
  on public.savings_contributions (user_id, date desc, created_at desc);
create index if not exists savings_contributions_goal_idx
  on public.savings_contributions (goal_id, date desc);

alter table public.entries enable row level security;
alter table public.categories enable row level security;
alter table public.budgets enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'entries',
    'categories',
    'budgets',
    'recurring_rules',
    'savings_goals',
    'savings_contributions'
  ]
  loop
    execute format('drop policy if exists "Users manage their own rows" on public.%I', table_name);
    execute format(
      'create policy "Users manage their own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      table_name
    );
  end loop;
end
$$;

-- Receipt objects are private and live under <user-id>/<random-id>.<ext>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their own receipts" on storage.objects;
create policy "Users can read their own receipts"
  on storage.objects for select
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload their own receipts" on storage.objects;
create policy "Users can upload their own receipts"
  on storage.objects for insert
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own receipts" on storage.objects;
create policy "Users can update their own receipts"
  on storage.objects for update
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own receipts" on storage.objects;
create policy "Users can delete their own receipts"
  on storage.objects for delete
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
