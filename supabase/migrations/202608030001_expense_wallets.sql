-- Expenses are funded by an income wallet. Existing expenses default to the
-- Kash Arts wallet, matching the application's default selection.

alter table public.entries add column if not exists source_cat text;
alter table public.recurring_rules add column if not exists source_cat text;

-- Very old accounts may not have an income category. Give those accounts the
-- same Kash Arts default used by the form before assigning legacy expenses.
insert into public.categories (
  user_id, type, key, label, icon, color, sort_order
)
select distinct
  legacy.user_id, 'income', 'kasharts', 'Kash Arts', 'Palette', '#2FA98C', 0
from (
  select user_id from public.entries where type = 'expense'
  union
  select user_id from public.recurring_rules where type = 'expense'
) legacy
where not exists (
    select 1 from public.categories category
    where category.user_id = legacy.user_id and category.type = 'income'
  )
on conflict (user_id, type, key) do nothing;

update public.entries
set source_cat = (
  select category.key
  from public.categories category
  where category.user_id = entries.user_id and category.type = 'income'
  order by (category.key = 'kasharts') desc, category.sort_order, category.created_at
  limit 1
)
where type = 'expense' and source_cat is null;

update public.recurring_rules
set source_cat = (
  select category.key
  from public.categories category
  where category.user_id = recurring_rules.user_id and category.type = 'income'
  order by (category.key = 'kasharts') desc, category.sort_order, category.created_at
  limit 1
)
where type = 'expense' and source_cat is null;

alter table public.entries
  drop constraint if exists entries_source_cat_by_type;
alter table public.entries
  add constraint entries_source_cat_by_type check (
    (type = 'expense' and source_cat is not null)
    or (type = 'income' and source_cat is null)
  );

alter table public.recurring_rules
  drop constraint if exists recurring_rules_source_cat_by_type;
alter table public.recurring_rules
  add constraint recurring_rules_source_cat_by_type check (
    (type = 'expense' and source_cat is not null)
    or (type = 'income' and source_cat is null)
  );

create index if not exists entries_user_source_cat_idx
  on public.entries (user_id, source_cat)
  where type = 'expense' and deleted_at is null;

create or replace function public.validate_entry_source_wallet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.type = 'income' then
    new.source_cat := null;
    return new;
  end if;

  if nullif(btrim(new.source_cat), '') is null then
    raise exception 'Choose which income wallet is paying.' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.categories
    where user_id = new.user_id
      and type = 'income'
      and key = new.source_cat
  ) then
    raise exception 'The selected income wallet does not exist.' using errcode = '23503';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_entry_source_wallet_trigger on public.entries;
create trigger validate_entry_source_wallet_trigger
before insert or update of type, source_cat, user_id
on public.entries
for each row execute function public.validate_entry_source_wallet();

drop trigger if exists validate_recurring_source_wallet_trigger
  on public.recurring_rules;
create trigger validate_recurring_source_wallet_trigger
before insert or update of type, source_cat, user_id
on public.recurring_rules
for each row execute function public.validate_entry_source_wallet();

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
    coalesce((
      select sum(amount) from public.entries
      where user_id = p_user_id and type = 'income' and cat = p_cat
        and deleted_at is null
    ), 0)
    - coalesce((
      select sum(amount) from public.entries
      where user_id = p_user_id and type = 'expense' and source_cat = p_cat
        and deleted_at is null
    ), 0)
    - coalesce((
      select sum(amount) from public.savings_contributions
      where user_id = p_user_id and linked_cat = p_cat and amount > 0
    ), 0)
    - coalesce((
      select sum(amount) from public.momo_advance_transactions
      where user_id = p_user_id and kind = 'repayment' and linked_cat = p_cat
    ), 0),
    0
  )::bigint;
$$;

revoke all on function public.income_wallet_available(uuid, text) from public;

create or replace function public.add_savings_contribution_atomic(
  p_goal_id uuid,
  p_amount bigint,
  p_kind text,
  p_note text,
  p_date date,
  p_linked_cat text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_contribution_id uuid;
  v_available bigint;
  v_saved bigint;
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  if p_amount <= 0 then
    raise exception 'Enter an amount greater than 0.' using errcode = '22023';
  end if;
  if p_kind not in ('deposit', 'withdraw') then
    raise exception 'Choose deposit or withdrawal.' using errcode = '22023';
  end if;
  if nullif(btrim(p_linked_cat), '') is null then
    raise exception 'Choose a linked category.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if not exists (
    select 1 from public.savings_goals
    where id = p_goal_id and user_id = v_user_id
  ) then
    raise exception 'Savings goal not found.' using errcode = 'P0002';
  end if;

  if p_kind = 'deposit' then
    v_available := public.income_wallet_available(v_user_id, p_linked_cat);
    if p_amount > v_available then
      raise exception 'Only UGX % is available in that category.',
        to_char(v_available, 'FM999G999G999G999G990') using errcode = 'P0001';
    end if;
  else
    select greatest(coalesce(sum(amount), 0), 0)
    into v_saved
    from public.savings_contributions
    where user_id = v_user_id and goal_id = p_goal_id;
    if p_amount > v_saved then
      raise exception 'This goal only holds UGX %.',
        to_char(v_saved, 'FM999G999G999G999G990') using errcode = 'P0001';
    end if;
  end if;

  insert into public.savings_contributions (
    user_id, goal_id, amount, note, date, linked_cat
  ) values (
    v_user_id, p_goal_id,
    case when p_kind = 'withdraw' then -p_amount else p_amount end,
    coalesce(p_note, ''), p_date, p_linked_cat
  ) returning id into v_contribution_id;

  return v_contribution_id;
end;
$$;

create or replace function public.make_momo_repayment_atomic(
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
  if p_amount <= 0 then
    raise exception 'Enter an amount greater than 0.' using errcode = '22023';
  end if;
  if nullif(btrim(p_linked_cat), '') is null then
    raise exception 'Choose the income wallet paying this.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  select greatest(coalesce(sum(case
    when kind in ('advance', 'fee') then amount
    when kind = 'repayment' then -amount
    else 0
  end), 0), 0)
  into v_outstanding
  from public.momo_advance_transactions
  where user_id = v_user_id;

  if p_amount > v_outstanding then
    raise exception 'Only UGX % is currently owed.',
      to_char(v_outstanding, 'FM999G999G999G999G990') using errcode = 'P0001';
  end if;

  v_available := public.income_wallet_available(v_user_id, p_linked_cat);
  if p_amount > v_available then
    raise exception 'Only UGX % is in that wallet.',
      to_char(v_available, 'FM999G999G999G999G990') using errcode = 'P0001';
  end if;

  insert into public.momo_advance_transactions (
    user_id, kind, amount, date, linked_cat, note
  ) values (
    v_user_id, 'repayment', p_amount, p_date, p_linked_cat,
    coalesce(nullif(btrim(p_note), ''), 'Manual MoMo Advance repayment')
  ) returning id into v_transaction_id;

  return v_transaction_id;
end;
$$;
