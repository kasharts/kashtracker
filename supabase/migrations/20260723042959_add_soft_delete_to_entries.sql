alter table public.entries add column if not exists deleted_at timestamptz;
create index if not exists entries_deleted_at_idx on public.entries (deleted_at);;
