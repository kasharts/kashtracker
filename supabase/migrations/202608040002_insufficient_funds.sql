-- Enforce non-negative income wallets for every entry mutation, including
-- inserts, edits, soft-deletes, restores, and recurring entry generation.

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
  )::bigint;
$$;

revoke all on function public.income_wallet_raw_available_excluding_entry(uuid, text, uuid)
  from public;

create or replace function public.validate_entry_source_wallet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wallet text;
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
    v_after := public.income_wallet_raw_available_excluding_entry(
      new.user_id, v_wallet, v_excluded_id
    );

    if new.deleted_at is null and new.type = 'income' and new.cat = v_wallet then
      v_after := v_after + new.amount;
    elsif new.deleted_at is null and new.type = 'expense' and new.source_cat = v_wallet then
      v_after := v_after - new.amount;
    end if;

    if v_after < 0 then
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

drop trigger if exists validate_entry_source_wallet_trigger on public.entries;
create trigger validate_entry_source_wallet_trigger
before insert or update of type, cat, source_cat, amount, deleted_at, user_id
on public.entries
for each row execute function public.validate_entry_source_wallet();
