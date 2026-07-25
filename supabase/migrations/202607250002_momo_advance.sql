create table if not exists public.momo_advance_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('advance', 'repayment', 'fee')),
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  note text not null default '',
  linked_cat text,
  source_entry_id uuid unique references public.entries(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists momo_advance_transactions_user_date_idx
  on public.momo_advance_transactions (user_id, date desc, created_at desc);

alter table public.momo_advance_transactions enable row level security;

drop policy if exists "Users can view their MoMo Advance transactions"
  on public.momo_advance_transactions;
create policy "Users can view their MoMo Advance transactions"
  on public.momo_advance_transactions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create their MoMo Advance transactions"
  on public.momo_advance_transactions;
create policy "Users can create their MoMo Advance transactions"
  on public.momo_advance_transactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their MoMo Advance transactions"
  on public.momo_advance_transactions;
create policy "Users can update their MoMo Advance transactions"
  on public.momo_advance_transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their MoMo Advance transactions"
  on public.momo_advance_transactions;
create policy "Users can delete their MoMo Advance transactions"
  on public.momo_advance_transactions for delete
  using (auth.uid() = user_id);

-- Serialize repayments per user and reject overpayment even if two requests
-- arrive together or a client bypasses the application-level validation.
create or replace function public.validate_momo_advance_repayment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_outstanding bigint;
begin
  if new.kind <> 'repayment' then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  select greatest(
    coalesce(sum(
      case
        when kind in ('advance', 'fee') then amount
        when kind = 'repayment' then -amount
        else 0
      end
    ), 0),
    0
  )
  into v_outstanding
  from public.momo_advance_transactions
  where user_id = new.user_id
    and id is distinct from new.id;

  if new.amount > v_outstanding then
    raise exception 'Repayment exceeds the outstanding MoMo Advance balance';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_momo_advance_repayment_trigger
  on public.momo_advance_transactions;
create trigger validate_momo_advance_repayment_trigger
before insert or update of kind, amount
on public.momo_advance_transactions
for each row
execute function public.validate_momo_advance_repayment();

-- A Kash Arts income entry pays the current MoMo Advance balance first.
-- Re-running this function after an edit updates the linked repayment, while
-- changing or deleting the income entry removes that automatic repayment.
create or replace function public.sync_kasharts_momo_repayment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_outstanding bigint;
  v_repayment bigint;
begin
  if new.type <> 'income'
     or new.cat <> 'kasharts'
     or new.deleted_at is not null then
    delete from public.momo_advance_transactions
    where source_entry_id = new.id;
    return new;
  end if;

  select greatest(
    coalesce(sum(
      case
        when kind in ('advance', 'fee') then amount
        when kind = 'repayment' then -amount
        else 0
      end
    ), 0),
    0
  )
  into v_outstanding
  from public.momo_advance_transactions
  where user_id = new.user_id
    and source_entry_id is distinct from new.id;

  v_repayment := least(new.amount::bigint, v_outstanding);

  if v_repayment > 0 then
    insert into public.momo_advance_transactions (
      user_id,
      kind,
      amount,
      date,
      note,
      linked_cat,
      source_entry_id
    )
    values (
      new.user_id,
      'repayment',
      v_repayment,
      new.date,
      'Automatically repaid from Kash Arts income',
      'kasharts',
      new.id
    )
    on conflict (source_entry_id) do update
      set amount = excluded.amount,
          date = excluded.date,
          note = excluded.note,
          linked_cat = excluded.linked_cat;
  else
    delete from public.momo_advance_transactions
    where source_entry_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_kasharts_momo_repayment_trigger
  on public.entries;
create trigger sync_kasharts_momo_repayment_trigger
after insert or update of type, cat, amount, date, deleted_at
on public.entries
for each row
execute function public.sync_kasharts_momo_repayment();
