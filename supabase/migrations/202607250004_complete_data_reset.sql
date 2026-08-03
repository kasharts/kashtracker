-- Reset all financial records for the signed-in user in one transaction.
-- Receipt objects are removed through the Storage API after this RPC succeeds.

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

  delete from public.savings_contributions where user_id = v_user_id;
  delete from public.savings_goals where user_id = v_user_id;
  delete from public.budgets where user_id = v_user_id;
  delete from public.momo_advance_transactions where user_id = v_user_id;
  delete from public.entries where user_id = v_user_id;
  delete from public.recurring_rules where user_id = v_user_id;
  delete from public.categories where user_id = v_user_id;
end;
$$;

revoke all on function public.reset_financial_data() from public;
grant execute on function public.reset_financial_data() to authenticated;
