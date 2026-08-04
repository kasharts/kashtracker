create table if not exists public.loans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lender_name text not null check (char_length(btrim(lender_name)) between 1 and 120),
  lender_type text not null check (
    lender_type in ('person', 'business', 'organization', 'app', 'bank', 'other')
  ),
  reference text not null default '',
  purpose text not null default '',
  due_date date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.loan_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  loan_id uuid not null,
  kind text not null check (kind in ('disbursement', 'interest', 'fee', 'repayment')),
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  linked_cat text,
  note text not null default '',
  created_at timestamptz not null default now(),
  foreign key (loan_id, user_id) references public.loans(id, user_id) on delete cascade,
  check (
    (kind in ('disbursement', 'repayment') and linked_cat is not null)
    or (kind in ('interest', 'fee') and linked_cat is null)
  )
);

create index if not exists loans_user_due_idx
  on public.loans (user_id, due_date, created_at desc);
create index if not exists loan_transactions_user_date_idx
  on public.loan_transactions (user_id, date desc, created_at desc);
create index if not exists loan_transactions_loan_idx
  on public.loan_transactions (loan_id, date desc, created_at desc);

alter table public.loans enable row level security;
alter table public.loan_transactions enable row level security;

drop policy if exists "Users manage their own loans" on public.loans;
drop policy if exists "Users read their own loans" on public.loans;
create policy "Users read their own loans"
  on public.loans for select
  using (auth.uid() = user_id);
drop policy if exists "Users update their own loans" on public.loans;
create policy "Users update their own loans"
  on public.loans for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users read their own loan transactions" on public.loan_transactions;
create policy "Users read their own loan transactions"
  on public.loan_transactions for select
  using (auth.uid() = user_id);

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
      where user_id = p_user_id and to_cat = p_cat), 0)
    + coalesce((select sum(amount) from public.loan_transactions
      where user_id = p_user_id and kind = 'disbursement' and linked_cat = p_cat), 0)
    - coalesce((select sum(amount) from public.loan_transactions
      where user_id = p_user_id and kind = 'repayment' and linked_cat = p_cat), 0),
    0
  )::bigint;
$$;

create or replace function public.income_wallet_raw_available_excluding_entry(
  p_user_id uuid,
  p_cat text,
  p_excluded_entry_id uuid default null
)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select (
    coalesce((select sum(amount) from public.entries
      where user_id = p_user_id and type = 'income' and cat = p_cat
        and deleted_at is null
        and (p_excluded_entry_id is null or id <> p_excluded_entry_id)), 0)
    - coalesce((select sum(amount) from public.entries
      where user_id = p_user_id and type = 'expense' and source_cat = p_cat
        and deleted_at is null
        and (p_excluded_entry_id is null or id <> p_excluded_entry_id)), 0)
    - coalesce((select sum(amount) from public.savings_contributions
      where user_id = p_user_id and linked_cat = p_cat and amount > 0), 0)
    - coalesce((select sum(amount) from public.momo_advance_transactions
      where user_id = p_user_id and kind = 'repayment' and linked_cat = p_cat), 0)
    - coalesce((select sum(amount) from public.wallet_transfers
      where user_id = p_user_id and from_cat = p_cat), 0)
    + coalesce((select sum(amount) from public.wallet_transfers
      where user_id = p_user_id and to_cat = p_cat), 0)
    + coalesce((select sum(amount) from public.loan_transactions
      where user_id = p_user_id and kind = 'disbursement' and linked_cat = p_cat), 0)
    - coalesce((select sum(amount) from public.loan_transactions
      where user_id = p_user_id and kind = 'repayment' and linked_cat = p_cat), 0)
  )::bigint;
$$;

revoke all on function public.income_wallet_available(uuid, text) from public;
revoke all on function public.income_wallet_raw_available_excluding_entry(uuid, text, uuid)
  from public;

create or replace function public.create_general_loan_atomic(
  p_lender_name text,
  p_lender_type text,
  p_amount bigint,
  p_fee bigint,
  p_date date,
  p_due_date date,
  p_linked_cat text,
  p_reference text,
  p_purpose text,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_loan_id uuid;
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  if nullif(btrim(p_lender_name), '') is null then
    raise exception 'Enter the lender name.' using errcode = '22023';
  end if;
  if p_lender_type not in ('person', 'business', 'organization', 'app', 'bank', 'other') then
    raise exception 'Choose a valid lender type.' using errcode = '22023';
  end if;
  if p_amount <= 0 or p_fee < 0 then
    raise exception 'Enter valid loan amounts.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.categories where user_id = v_user_id
    and type = 'income' and key = p_linked_cat) then
    raise exception 'The receiving wallet does not exist.' using errcode = '23503';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  insert into public.loans (
    user_id, lender_name, lender_type, reference, purpose, due_date
  ) values (
    v_user_id, btrim(p_lender_name), p_lender_type,
    coalesce(p_reference, ''), coalesce(p_purpose, ''), p_due_date
  ) returning id into v_loan_id;

  insert into public.loan_transactions (
    user_id, loan_id, kind, amount, date, linked_cat, note
  ) values (
    v_user_id, v_loan_id, 'disbursement', p_amount, p_date, p_linked_cat,
    coalesce(nullif(btrim(p_note), ''), 'Loan received')
  );

  if p_fee > 0 then
    insert into public.loan_transactions (
      user_id, loan_id, kind, amount, date, linked_cat, note
    ) values (
      v_user_id, v_loan_id, 'fee', p_fee, p_date, null, 'Initial loan fee'
    );
  end if;

  return v_loan_id;
end;
$$;

create or replace function public.add_general_loan_transaction_atomic(
  p_loan_id uuid,
  p_kind text,
  p_amount bigint,
  p_date date,
  p_linked_cat text,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_transaction_id uuid;
  v_outstanding bigint;
  v_available bigint;
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  if p_kind not in ('disbursement', 'interest', 'fee', 'repayment') then
    raise exception 'Choose a valid loan transaction.' using errcode = '22023';
  end if;
  if p_amount <= 0 then
    raise exception 'Enter an amount greater than 0.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.loans
    where id = p_loan_id and user_id = v_user_id and archived_at is null) then
    raise exception 'Active loan not found.' using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if p_kind in ('disbursement', 'repayment') then
    if not exists (select 1 from public.categories where user_id = v_user_id
      and type = 'income' and key = p_linked_cat) then
      raise exception 'The selected wallet does not exist.' using errcode = '23503';
    end if;
  end if;

  if p_kind = 'repayment' then
    select greatest(coalesce(sum(case
      when kind in ('disbursement', 'interest', 'fee') then amount
      when kind = 'repayment' then -amount
      else 0 end), 0), 0)
    into v_outstanding from public.loan_transactions
    where user_id = v_user_id and loan_id = p_loan_id;

    if p_amount > v_outstanding then
      raise exception 'Only UGX % is currently owed on this loan.',
        to_char(v_outstanding, 'FM999G999G999G999G990') using errcode = 'P0001';
    end if;

    v_available := public.income_wallet_available(v_user_id, p_linked_cat);
    if p_amount > v_available then
      raise exception 'Only UGX % is available in that wallet.',
        to_char(v_available, 'FM999G999G999G999G990') using errcode = 'P0001';
    end if;
  end if;

  insert into public.loan_transactions (
    user_id, loan_id, kind, amount, date, linked_cat, note
  ) values (
    v_user_id, p_loan_id, p_kind, p_amount, p_date,
    case when p_kind in ('disbursement', 'repayment') then p_linked_cat else null end,
    coalesce(p_note, '')
  ) returning id into v_transaction_id;

  return v_transaction_id;
end;
$$;

revoke all on function public.create_general_loan_atomic(text, text, bigint, bigint, date, date, text, text, text, text)
  from public;
grant execute on function public.create_general_loan_atomic(text, text, bigint, bigint, date, date, text, text, text, text)
  to authenticated;
revoke all on function public.add_general_loan_transaction_atomic(uuid, text, bigint, date, text, text)
  from public;
grant execute on function public.add_general_loan_transaction_atomic(uuid, text, bigint, date, text, text)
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
  delete from public.loan_transactions where user_id = v_user_id;
  delete from public.loans where user_id = v_user_id;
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
