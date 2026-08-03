-- Shared rate limits for serverless API instances. Limits are enforced per
-- authenticated user and bucket inside Postgres, not in process memory.

create table if not exists public.api_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 1 check (request_count > 0),
  primary key (user_id, bucket)
);

alter table public.api_rate_limits enable row level security;

create or replace function public.check_rate_limit(p_bucket text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_limit integer;
  v_window interval := interval '1 minute';
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  v_limit := case p_bucket
    when 'assistant' then 20
    when 'entry_write' then 60
    else null
  end;
  if v_limit is null then
    raise exception 'Unknown rate-limit bucket.' using errcode = '22023';
  end if;

  insert into public.api_rate_limits (
    user_id, bucket, window_started_at, request_count
  )
  values (v_user_id, p_bucket, now(), 1)
  on conflict (user_id, bucket) do update
  set request_count = case
        when api_rate_limits.window_started_at <= now() - v_window then 1
        else api_rate_limits.request_count + 1
      end,
      window_started_at = case
        when api_rate_limits.window_started_at <= now() - v_window then now()
        else api_rate_limits.window_started_at
      end
  returning request_count into v_count;

  return v_count <= v_limit;
end;
$$;

revoke all on table public.api_rate_limits from anon, authenticated;
revoke all on function public.check_rate_limit(text) from public;
grant execute on function public.check_rate_limit(text) to authenticated;
