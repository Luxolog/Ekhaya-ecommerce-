-- Rate-limit demo username authentication attempts across serverless instances.
-- Only a keyed digest of the request identity is stored; raw IPs/usernames are not persisted.
create table if not exists private.demo_login_rate_limits (
  identity_hash text primary key,
  window_started_at timestamptz not null,
  attempt_count integer not null default 0,
  blocked_until timestamptz,
  updated_at timestamptz not null default now()
);
revoke all on private.demo_login_rate_limits from public, anon, authenticated;

create or replace function public.consume_demo_login_attempt(p_identity_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row private.demo_login_rate_limits%rowtype;
  v_now timestamptz := now();
begin
  if p_identity_hash is null or p_identity_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  insert into private.demo_login_rate_limits(identity_hash, window_started_at, attempt_count, updated_at)
  values (p_identity_hash, v_now, 1, v_now)
  on conflict (identity_hash) do update
    set window_started_at = case
          when private.demo_login_rate_limits.window_started_at <= v_now - interval '10 minutes'
            then v_now
          else private.demo_login_rate_limits.window_started_at
        end,
        attempt_count = case
          when private.demo_login_rate_limits.window_started_at <= v_now - interval '10 minutes'
            then 1
          else private.demo_login_rate_limits.attempt_count + 1
        end,
        blocked_until = case
          when private.demo_login_rate_limits.window_started_at <= v_now - interval '10 minutes'
            then null
          when private.demo_login_rate_limits.attempt_count + 1 > 10
            then coalesce(private.demo_login_rate_limits.blocked_until, v_now + interval '10 minutes')
          else private.demo_login_rate_limits.blocked_until
        end,
        updated_at = v_now
  returning * into v_row;

  -- Opportunistically remove a bounded batch of stale identities. This keeps
  -- the private table from growing indefinitely without requiring pg_cron.
  delete from private.demo_login_rate_limits
  where ctid in (
    select ctid
    from private.demo_login_rate_limits
    where updated_at < v_now - interval '1 day'
    order by updated_at
    limit 100
  );

  return v_row.attempt_count <= 10
     and (v_row.blocked_until is null or v_row.blocked_until <= v_now);
end;
$$;
revoke all on function public.consume_demo_login_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_demo_login_attempt(text) to service_role;

create index if not exists demo_login_rate_limits_updated_at_idx
  on private.demo_login_rate_limits(updated_at);

comment on function public.consume_demo_login_attempt(text) is
  'Atomically permits at most ten username-login attempts per keyed identity per ten-minute window.';
