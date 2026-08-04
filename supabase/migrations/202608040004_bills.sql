create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  amount bigint not null check (amount > 0),
  cat text not null,
  source_cat text not null,
  frequency text not null check (frequency in ('once', 'weekly', 'monthly', 'yearly')),
  due_date date not null,
  anchor_day smallint not null check (anchor_day between 1 and 31),
  reminder_days smallint not null default 3 check (reminder_days between 0 and 30),
  note text not null default '',
  tag text not null default 'Personal' check (tag in ('Personal', 'Business')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.bill_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bill_id uuid not null,
  due_date date not null,
  action_date date not null default current_date,
  status text not null check (status in ('paid', 'skipped')),
  amount bigint not null check (amount >= 0),
  entry_id uuid references public.entries(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (bill_id, user_id) references public.bills(id, user_id) on delete restrict,
  unique (bill_id, due_date),
  check ((status = 'paid' and amount > 0 and entry_id is not null)
    or (status = 'skipped' and amount = 0 and entry_id is null))
);

create index if not exists bills_user_due_idx
  on public.bills (user_id, active, due_date);
create index if not exists bill_payments_user_date_idx
  on public.bill_payments (user_id, action_date desc);

alter table public.bills enable row level security;
alter table public.bill_payments enable row level security;

drop policy if exists "Users read their own bills" on public.bills;
create policy "Users read their own bills" on public.bills for select
  using (auth.uid() = user_id);
drop policy if exists "Users add their own bills" on public.bills;
create policy "Users add their own bills" on public.bills for insert
  with check (auth.uid() = user_id);
drop policy if exists "Users update their own bills" on public.bills;
create policy "Users update their own bills" on public.bills for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users read their own bill payments" on public.bill_payments;
create policy "Users read their own bill payments" on public.bill_payments for select
  using (auth.uid() = user_id);

create or replace function public.validate_bill_categories()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.categories where user_id = new.user_id
    and type = 'expense' and key = new.cat) then
    raise exception 'The selected expense category does not exist.' using errcode = '23503';
  end if;
  if not exists (select 1 from public.categories where user_id = new.user_id
    and type = 'income' and key = new.source_cat) then
    raise exception 'The selected payment wallet does not exist.' using errcode = '23503';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_bill_categories_trigger on public.bills;
create trigger validate_bill_categories_trigger
before insert or update of user_id, cat, source_cat on public.bills
for each row execute function public.validate_bill_categories();

create or replace function public.next_bill_due_date(
  p_due_date date,
  p_frequency text,
  p_anchor_day integer
)
returns date
language plpgsql
immutable
set search_path = public
as $$
declare
  v_first date;
  v_last date;
begin
  if p_frequency = 'weekly' then return p_due_date + 7; end if;
  if p_frequency = 'monthly' then
    v_first := (date_trunc('month', p_due_date)::date + interval '1 month')::date;
    v_last := (v_first + interval '1 month' - interval '1 day')::date;
    return make_date(extract(year from v_first)::int, extract(month from v_first)::int,
      least(p_anchor_day, extract(day from v_last)::int));
  end if;
  if p_frequency = 'yearly' then
    v_first := make_date(extract(year from p_due_date)::int + 1,
      extract(month from p_due_date)::int, 1);
    v_last := (v_first + interval '1 month' - interval '1 day')::date;
    return make_date(extract(year from v_first)::int, extract(month from v_first)::int,
      least(p_anchor_day, extract(day from v_last)::int));
  end if;
  return null;
end;
$$;

create or replace function public.pay_bill_atomic(
  p_bill_id uuid,
  p_action_date date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_bill public.bills%rowtype;
  v_entry_id uuid;
  v_available bigint;
  v_next date;
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));
  select * into v_bill from public.bills
  where id = p_bill_id and user_id = v_user_id and active for update;
  if not found then raise exception 'Active bill not found.' using errcode = 'P0002'; end if;

  v_available := public.income_wallet_available(v_user_id, v_bill.source_cat);
  if v_bill.amount > v_available then
    raise exception 'Only UGX % is available in the payment wallet.',
      to_char(v_available, 'FM999G999G999G999G990') using errcode = 'P0001';
  end if;

  insert into public.entries (
    user_id, type, cat, source_cat, amount, note, tag, date
  ) values (
    v_user_id, 'expense', v_bill.cat, v_bill.source_cat, v_bill.amount,
    coalesce(nullif(btrim(v_bill.note), ''), v_bill.name), v_bill.tag, p_action_date
  ) returning id into v_entry_id;

  insert into public.bill_payments (
    user_id, bill_id, due_date, action_date, status, amount, entry_id
  ) values (
    v_user_id, v_bill.id, v_bill.due_date, p_action_date, 'paid', v_bill.amount, v_entry_id
  );

  v_next := public.next_bill_due_date(v_bill.due_date, v_bill.frequency, v_bill.anchor_day);
  update public.bills set due_date = coalesce(v_next, due_date),
    active = v_next is not null where id = v_bill.id;
  return v_entry_id;
end;
$$;

create or replace function public.skip_bill_atomic(
  p_bill_id uuid,
  p_action_date date
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_bill public.bills%rowtype;
  v_next date;
begin
  if v_user_id is null then
    raise exception 'You need to be signed in.' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));
  select * into v_bill from public.bills
  where id = p_bill_id and user_id = v_user_id and active for update;
  if not found then raise exception 'Active bill not found.' using errcode = 'P0002'; end if;
  insert into public.bill_payments (
    user_id, bill_id, due_date, action_date, status, amount, entry_id
  ) values (v_user_id, v_bill.id, v_bill.due_date, p_action_date, 'skipped', 0, null);
  v_next := public.next_bill_due_date(v_bill.due_date, v_bill.frequency, v_bill.anchor_day);
  update public.bills set due_date = coalesce(v_next, due_date),
    active = v_next is not null where id = v_bill.id;
end;
$$;

revoke all on function public.pay_bill_atomic(uuid, date) from public;
grant execute on function public.pay_bill_atomic(uuid, date) to authenticated;
revoke all on function public.skip_bill_atomic(uuid, date) from public;
grant execute on function public.skip_bill_atomic(uuid, date) to authenticated;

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
  delete from public.bill_payments where user_id = v_user_id;
  delete from public.bills where user_id = v_user_id;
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
