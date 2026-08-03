create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  type text not null check (type in ('income', 'expense')),
  cat text not null,
  amount integer not null check (amount > 0),
  note text default '',
  tag text not null check (tag in ('Personal', 'Business')),
  date date not null default current_date,
  created_at timestamptz not null default now(),
  constraint entries_cat_matches_type check (
    (type = 'income' and cat in ('dbb', 'kasharts', 'other'))
    or
    (type = 'expense' and cat in ('food', 'transport', 'bills', 'business', 'momo', 'other'))
  )
);

create index entries_user_id_date_idx on public.entries (user_id, date desc);

alter table public.entries enable row level security;

create policy "Users can view their own entries"
  on public.entries for select
  using (auth.uid() = user_id);

create policy "Users can insert their own entries"
  on public.entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own entries"
  on public.entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own entries"
  on public.entries for delete
  using (auth.uid() = user_id);;
