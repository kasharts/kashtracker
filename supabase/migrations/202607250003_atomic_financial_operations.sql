-- Keep balance validation and insertion in one database transaction.
-- Application-side checks alone can be bypassed by concurrent requests.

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

  -- All balance-changing operations for one user share this transaction lock.
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if not exists (
    select 1
    from public.savings_goals
    where id = p_goal_id and user_id = v_user_id
  ) then
    raise exception 'Savings goal not found.' using errcode = 'P0002';
  end if;

  if p_kind = 'deposit' then
    select
      coalesce((
        select sum(amount)
        from public.entries
        where user_id = v_user_id
          and type = 'income'
          and cat = p_linked_cat
          and deleted_at is null
      ), 0)
      - coalesce((
        select sum(amount)
        from public.savings_contributions
        where user_id = v_user_id
          and linked_cat = p_linked_cat
          and amount > 0
      ), 0)
      - coalesce((
        select sum(amount)
        from public.momo_advance_transactions
        where user_id = v_user_id
          and kind = 'repayment'
          and linked_cat = p_linked_cat
      ), 0)
    into v_available;

    if p_amount > greatest(v_available, 0) then
      raise exception 'Only UGX % is available in that category.',
        to_char(greatest(v_available, 0), 'FM999G999G999G999G990')
        using errcode = 'P0001';
    end if;
  else
    select coalesce(sum(amount), 0)
    into v_saved
    from public.savings_contributions
    where user_id = v_user_id and goal_id = p_goal_id;

    if p_amount > greatest(v_saved, 0) then
      raise exception 'This goal only holds UGX %.',
        to_char(greatest(v_saved, 0), 'FM999G999G999G999G990')
        using errcode = 'P0001';
    end if;
  end if;

  insert into public.savings_contributions (
    user_id, goal_id, amount, note, date, linked_cat
  )
  values (
    v_user_id,
    p_goal_id,
    case when p_kind = 'withdraw' then -p_amount else p_amount end,
    coalesce(p_note, ''),
    p_date,
    p_linked_cat
  )
  returning id into v_contribution_id;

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

  select greatest(coalesce(sum(
    case
      when kind in ('advance', 'fee') then amount
      when kind = 'repayment' then -amount
      else 0
    end
  ), 0), 0)
  into v_outstanding
  from public.momo_advance_transactions
  where user_id = v_user_id;

  if p_amount > v_outstanding then
    raise exception 'Only UGX % is currently owed.',
      to_char(v_outstanding, 'FM999G999G999G999G990')
      using errcode = 'P0001';
  end if;

  select
    coalesce((
      select sum(amount)
      from public.entries
      where user_id = v_user_id
        and type = 'income'
        and cat = p_linked_cat
        and deleted_at is null
    ), 0)
    - coalesce((
      select sum(amount)
      from public.savings_contributions
      where user_id = v_user_id
        and linked_cat = p_linked_cat
        and amount > 0
    ), 0)
    - coalesce((
      select sum(amount)
      from public.momo_advance_transactions
      where user_id = v_user_id
        and kind = 'repayment'
        and linked_cat = p_linked_cat
    ), 0)
  into v_available;

  if p_amount > greatest(v_available, 0) then
    raise exception 'Only UGX % is in that wallet.',
      to_char(greatest(v_available, 0), 'FM999G999G999G999G990')
      using errcode = 'P0001';
  end if;

  insert into public.momo_advance_transactions (
    user_id, kind, amount, date, linked_cat, note
  )
  values (
    v_user_id,
    'repayment',
    p_amount,
    p_date,
    p_linked_cat,
    coalesce(nullif(btrim(p_note), ''), 'Manual MoMo Advance repayment')
  )
  returning id into v_transaction_id;

  return v_transaction_id;
end;
$$;

revoke all on function public.add_savings_contribution_atomic(uuid, bigint, text, text, date, text)
  from public;
grant execute on function public.add_savings_contribution_atomic(uuid, bigint, text, text, date, text)
  to authenticated;

revoke all on function public.make_momo_repayment_atomic(bigint, date, text, text)
  from public;
grant execute on function public.make_momo_repayment_atomic(bigint, date, text, text)
  to authenticated;
