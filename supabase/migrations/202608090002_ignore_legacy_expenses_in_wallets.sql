-- Wallet funding was introduced on 2026-08-04. The original migration
-- assigned every older expense to Kash Arts even though users had never
-- selected a paying wallet. Preserve those records unchanged, but exclude
-- them from wallet balances so they cannot manufacture a hidden deficit.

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
        and deleted_at is null
        and created_at >= timestamptz '2026-08-04 00:00:00+00'), 0)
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
        and created_at >= timestamptz '2026-08-04 00:00:00+00'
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
