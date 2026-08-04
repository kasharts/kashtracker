create table if not exists public.wallet_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  from_cat text not null,
  to_cat text not null,
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  note text not null default '',
  created_at timestamptz not null default now(),
  check (from_cat <> to_cat)
);

create index if not exists wallet_transfers_user_date_idx
  on public.wallet_transfers (user_id, date desc, created_at desc);

alter table public.wallet_transfers enable row level security;

drop policy if exists "Users manage their own rows" on public.wallet_transfers;
create policy "Users manage their own rows"
  on public.wallet_transfers for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.income_wallet_available(
  p_user_id uuid,
  p_cat text
)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select greatest(
    coalesce((select sum(amount) from public.entries
      where user_id = p_user_id and type = 'income' and cat = p_cat
        and deleted_at is null), 0)
    - coalesce((select sum(amount) from public.entries
      where user_id = p_user_id and type = 'expense' and source_cat = p_cat
        and deleted_at is null), 0)
    - coalesce((select sum(amount) from public.savings_contributions
      where user_id = p_user_id and linked_cat = p_cat and amount > 0), 0)
    - coalesce((select sum(amount) from public.momo_advance_transactions
      where user_id = p_user_id and kind = 'repayment' and linked_cat = p_cat), 0)
    - coalesce((select sum(amount) from public.wallet_transfers
      where user_id = p_user_id and from_cat = p_cat), 0)
    + coalesce((select sum(amount) from public.wallet_transfers
      where user_id = p_user_id and to_cat = p_cat), 0),
    0
  )::bigint;
$$;

revoke all on function public.income_wallet_available(uuid, text) from public;

create or replace function public.create_wallet_transfer_atomic(
  p_from_cat text,
  p_to_cat text,
  p_amount bigint,
  p_date date,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_available bigint;
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  if p_amount <= 0 then
    raise exception 'Enter an amount greater than 0.' using errcode = '22023';
  end if;
  if p_from_cat = p_to_cat then
    raise exception 'Choose two different wallets.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if not exists (select 1 from public.categories where user_id = v_user_id
    and type = 'income' and key = p_from_cat)
    or not exists (select 1 from public.categories where user_id = v_user_id
    and type = 'income' and key = p_to_cat) then
    raise exception 'One of the selected wallets does not exist.' using errcode = '23503';
  end if;

  v_available := public.income_wallet_available(v_user_id, p_from_cat);
  if p_amount > v_available then
    raise exception 'Only UGX % is available in the source wallet.',
      to_char(v_available, 'FM999G999G999G999G990') using errcode = 'P0001';
  end if;

  insert into public.wallet_transfers (
    user_id, from_cat, to_cat, amount, date, note
  ) values (
    v_user_id, p_from_cat, p_to_cat, p_amount, p_date, coalesce(p_note, '')
  ) returning id into v_id;
  return v_id;
end;
$$;

revoke all on function public.create_wallet_transfer_atomic(text, text, bigint, date, text)
  from public;
grant execute on function public.create_wallet_transfer_atomic(text, text, bigint, date, text)
  to authenticated;

create or replace function public.reset_financial_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));
  delete from public.wallet_transfers where user_id = v_user_id;
  delete from public.savings_contributions where user_id = v_user_id;
  delete from public.savings_goals where user_id = v_user_id;
  delete from public.budgets where user_id = v_user_id;
  delete from public.momo_advance_transactions where user_id = v_user_id;
  delete from public.entries where user_id = v_user_id;
  delete from public.recurring_rules where user_id = v_user_id;
  delete from public.categories where user_id = v_user_id;
end;
$$;
