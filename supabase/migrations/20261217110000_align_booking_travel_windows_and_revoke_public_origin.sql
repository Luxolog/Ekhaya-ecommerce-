-- Align public booking slots with persisted travel buffers and retire public origin disclosure.
-- This migration is intentionally additive and must be tested before production application.

create or replace function public.get_public_service_booking_slots(
  p_store_slug text,
  p_service_product_id uuid,
  p_date date
)
returns table(slot_start timestamptz, slot_end timestamptz)
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public', 'private'
as $function$
declare
  v_store_id uuid;
  v_timezone text;
  v_duration integer;
  v_opening timestamptz;
  v_closing timestamptz;
  v_interval integer;
  v_travel_enabled boolean;
  v_candidate_travel_minutes integer := 0;
begin
  if p_date is null then return; end if;

  select s.id, coalesce(nullif(s.timezone, ''), 'Africa/Johannesburg'),
         coalesce((s.settings->'booking_travel'->>'enabled')::boolean, false)
    into v_store_id, v_timezone, v_travel_enabled
  from public.stores s
  where s.slug = lower(btrim(p_store_slug)) and s.status = 'published';

  if v_store_id is null then return; end if;
  if p_date < (now() at time zone v_timezone)::date
     or p_date > (now() at time zone v_timezone)::date + 90 then return; end if;

  select case when coalesce(p.metadata->>'duration_minutes', '') ~ '^[0-9]{1,3}$'
         then (p.metadata->>'duration_minutes')::integer else 60 end
    into v_duration
  from public.products p
  where p.id = p_service_product_id and p.store_id = v_store_id
    and p.status = 'published' and p.product_type in ('service', 'booking');

  if v_duration is null or v_duration < 15 or v_duration > 480 then return; end if;

  select (p_date + h.opens_at) at time zone v_timezone,
         (p_date + h.closes_at) at time zone v_timezone,
         h.slot_interval_minutes
    into v_opening, v_closing, v_interval
  from public.service_booking_hours h
  where h.store_id = v_store_id
    and h.weekday = extract(dow from p_date)::smallint
    and h.is_active = true;

  if v_opening is null or v_closing is null or v_interval is null then return; end if;

  -- Booking submissions require a customer address and an estimate plus a 15-minute
  -- traffic buffer when travel is enabled. The public slot query never reveals origin.
  -- Existing booking travel windows are taken from persisted, server-owned snapshots.
  return query
  with candidates as (
    select g.slot_start,
           g.slot_start + make_interval(mins => v_duration) as slot_end
    from generate_series(
      v_opening,
      v_closing - make_interval(mins => v_duration),
      make_interval(mins => v_interval)
    ) g(slot_start)
  )
  select c.slot_start, c.slot_end
  from candidates c
  where c.slot_start > now()
    and not exists (
      select 1 from public.service_bookings b
      where b.store_id = v_store_id
        and b.status in ('requested', 'confirmed', 'in_progress')
        and (b.starts_at - make_interval(mins =>
          case when coalesce(b.travel_required, false)
            then coalesce(b.travel_drive_minutes, 0) + coalesce(b.travel_buffer_minutes, 15)
            else 0 end)) < c.slot_end
        and b.ends_at > c.slot_start
    )
    and not exists (
      select 1 from public.service_booking_blackouts x
      where x.store_id = v_store_id
        and x.starts_at < c.slot_end
        and x.ends_at > c.slot_start
    )
  order by c.slot_start;
end;
$function$;

-- Public origin retrieval is retired. Server-side booking creation remains the
-- only permitted path to read/snapshot the protected origin.
revoke all on function public.get_public_service_booking_origin(text) from public;
revoke all on function public.get_public_service_booking_origin(text) from anon;
revoke all on function public.get_public_service_booking_origin(text) from authenticated;

-- Keep the availability RPC callable by storefront visitors; it returns time slots only.
revoke all on function public.get_public_service_booking_slots(text, uuid, date) from public;
grant execute on function public.get_public_service_booking_slots(text, uuid, date) to anon, authenticated;
