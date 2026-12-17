-- M9/M11: booking abuse controls, idempotency ledger, privacy retention support.
-- Apply only to a disposable/test Supabase database; production approval remains required.
create table if not exists public.service_booking_request_controls (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  request_key uuid not null,
  request_fingerprint text not null,
  booking_id uuid references public.service_bookings(id) on delete set null,
  response_status text not null default 'processing'
    check (response_status in ('processing','created','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, request_key)
);
create index if not exists service_booking_controls_created_idx
  on public.service_booking_request_controls(created_at);
alter table public.service_booking_request_controls enable row level security;
revoke all on public.service_booking_request_controls from public, anon, authenticated;
grant select, insert, update, delete on public.service_booking_request_controls to service_role;

create table if not exists public.service_booking_rate_limits (
  store_id uuid not null references public.stores(id) on delete cascade,
  client_hash text not null,
  window_started_at timestamptz not null,
  request_count integer not null default 1 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key(store_id, client_hash, window_started_at)
);
alter table public.service_booking_rate_limits enable row level security;
revoke all on public.service_booking_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.service_booking_rate_limits to service_role;

create or replace function public.consume_service_booking_rate_limit(
  p_store_id uuid, p_client_hash text, p_window_started_at timestamptz, p_limit integer
) returns boolean language plpgsql security definer
set search_path to 'pg_catalog','public'
as $function$
declare v_count integer;
begin
  if p_store_id is null or length(p_client_hash) < 32 or p_limit < 1 then return false; end if;
  insert into public.service_booking_rate_limits(store_id,client_hash,window_started_at,request_count)
  values(p_store_id,p_client_hash,p_window_started_at,1)
  on conflict(store_id,client_hash,window_started_at)
  do update set request_count=public.service_booking_rate_limits.request_count+1,
                updated_at=now()
  returning request_count into v_count;
  return v_count <= p_limit;
end;
$function$;
revoke all on function public.consume_service_booking_rate_limit(uuid,text,timestamptz,integer) from public, anon, authenticated;
grant execute on function public.consume_service_booking_rate_limit(uuid,text,timestamptz,integer) to service_role;

-- Retention cleanup is intentionally an explicit operator-run query, not an automatic
-- destructive schedule. Review legal/business retention requirements before execution.
comment on table public.service_booking_request_controls is
  'Service booking idempotency ledger; service_role only. Periodically purge old keys after retention review.';
comment on table public.service_booking_rate_limits is
  'Durable server-side per-store hashed-client booking request counters; service_role only.';
