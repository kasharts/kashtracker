-- A wallet may already be negative because of legacy entries or an older
-- accounting rule. Allow mutations that improve that balance (especially new
-- income), while continuing to reject changes that make an overdraft worse.

create or replace function public.validate_entry_source_wallet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wallet text;
  v_before bigint;
  v_after bigint;
  v_label text;
  v_excluded_id uuid := case when tg_op = 'INSERT' then null else old.id end;
begin
  if new.user_id is distinct from coalesce(old.user_id, new.user_id) then
    raise exception 'An entry cannot be moved to another account.' using errcode = '42501';
  end if;

  if new.type = 'income' then
    new.source_cat := null;
  else
    if nullif(btrim(new.source_cat), '') is null then
      raise exception 'Choose which income wallet is paying.' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.categories
      where user_id = new.user_id and type = 'income' and key = new.source_cat
    ) then
      raise exception 'The selected income wallet does not exist.' using errcode = '23503';
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  for v_wallet in
    select distinct wallet from (
      values
        (case when tg_op <> 'INSERT' and old.type = 'income' then old.cat end),
        (case when tg_op <> 'INSERT' and old.type = 'expense' then old.source_cat end),
        (case when new.type = 'income' then new.cat end),
        (case when new.type = 'expense' then new.source_cat end)
    ) affected(wallet)
    where wallet is not null
  loop
    v_before := public.income_wallet_raw_available_excluding_entry(
      new.user_id, v_wallet, v_excluded_id
    );

    if tg_op <> 'INSERT' and old.deleted_at is null
       and old.type = 'income' and old.cat = v_wallet then
      v_before := v_before + old.amount;
    elsif tg_op <> 'INSERT' and old.deleted_at is null
       and old.type = 'expense' and old.source_cat = v_wallet then
      v_before := v_before - old.amount;
    end if;

    v_after := public.income_wallet_raw_available_excluding_entry(
      new.user_id, v_wallet, v_excluded_id
    );

    if new.deleted_at is null and new.type = 'income' and new.cat = v_wallet then
      v_after := v_after + new.amount;
    elsif new.deleted_at is null and new.type = 'expense' and new.source_cat = v_wallet then
      v_after := v_after - new.amount;
    end if;

    if v_after < 0 and v_after < v_before then
      select label into v_label from public.categories
      where user_id = new.user_id and type = 'income' and key = v_wallet;
      raise exception 'This change would overdraw the % wallet by UGX %.',
        coalesce(v_label, v_wallet),
        to_char(abs(v_after), 'FM999G999G999G999G990')
        using errcode = 'P0001';
    end if;
  end loop;

  return new;
end;
$$;
