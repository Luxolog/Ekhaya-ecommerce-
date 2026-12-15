-- Preserve the customer's service address for ordinary bookings too.
-- Travel estimates and office-origin snapshots remain conditional on the merchant travel setting.
-- Travel-aware booking submission. Keeps the original RPC signature for existing callers.
-- New submissions can persist a server-calculated route snapshot and reserve the lead-in travel window.
create or replace function public.create_public_service_booking(
  p_store_slug text,
  p_service_product_id uuid,
  p_brand_code text,
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_start_at timestamptz,
  p_customer_note text,
  p_customer_address text,
  p_travel_distance_km numeric,
  p_travel_drive_minutes integer
)
returns table (booking_id uuid, booking_reference text, booking_status text)
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_store_id uuid;
  v_timezone text;
  v_service_name text;
  v_duration integer;
  v_brand_code text;
  v_end_at timestamptz;
  v_booking_id uuid;
  v_reference text;
  v_local_date date;
  v_travel_enabled boolean;
  v_origin text;
  v_travel_minutes integer := 0;
  v_customer_address text;
begin
  if p_customer_name is null or length(btrim(p_customer_name)) not between 2 and 120 then
    raise exception 'Please enter your full name.';
  end if;
  if p_customer_email is null or btrim(p_customer_email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Please enter a valid email address.';
  end if;
  if p_start_at is null or p_start_at <= now() or p_start_at > now() + interval '90 days' then
    raise exception 'Please choose an available future appointment.';
  end if;

  select s.id, coalesce(nullif(s.timezone, ''), 'Africa/Johannesburg'),
         coalesce((s.settings->'booking_travel'->>'enabled')::boolean, false),
         nullif(btrim(s.settings->'booking_travel'->>'origin_address'), '')
    into v_store_id, v_timezone, v_travel_enabled, v_origin
  from public.stores s
  where s.slug = lower(btrim(p_store_slug)) and s.status = 'published';

  if v_store_id is null then raise exception 'This business is not accepting online bookings.'; end if;

  select p.name,
         case when coalesce(p.metadata->>'duration_minutes', '') ~ '^[0-9]{1,3}$'
           then (p.metadata->>'duration_minutes')::integer else 60 end,
         coalesce(nullif(p.metadata->>'brand_code', ''), 'premium_touch')
    into v_service_name, v_duration, v_brand_code
  from public.products p
  where p.id = p_service_product_id and p.store_id = v_store_id
    and p.status = 'published' and p.product_type in ('service', 'booking');

  if v_service_name is null then raise exception 'The selected service is no longer available.'; end if;
  if v_duration < 15 or v_duration > 480 then raise exception 'The service duration is not configured correctly.'; end if;
  if p_brand_code is not null and p_brand_code <> v_brand_code then raise exception 'The selected service brand does not match.'; end if;

  if v_travel_enabled then
    if v_origin is null then raise exception 'The business office address is not configured.'; end if;
    if p_customer_address is null or length(btrim(p_customer_address)) < 8 then
      raise exception 'Enter the customer service address.';
    end if;
    if p_travel_distance_km is null or p_travel_distance_km < 0
       or p_travel_drive_minutes is null or p_travel_drive_minutes < 1 then
      raise exception 'A valid driving estimate is required before booking.';
    end if;
    v_travel_minutes := p_travel_drive_minutes + 15;
    v_customer_address := left(btrim(p_customer_address), 500);
  else
    -- The service address is required operational information even when route estimates are disabled.
    -- Keep it on the booking without recording a travel estimate or office-origin snapshot.
    v_customer_address := nullif(left(btrim(coalesce(p_customer_address, '')), 500), '');
  end if;

  v_local_date := (p_start_at at time zone v_timezone)::date;
  perform pg_advisory_xact_lock(hashtextextended(v_store_id::text || ':' || v_local_date::text, 0));

  if not exists (
    select 1 from public.get_public_service_booking_slots(p_store_slug, p_service_product_id, v_local_date) a
    where a.slot_start = p_start_at
  ) then raise exception 'That appointment slot is no longer available. Please choose another time.'; end if;

  v_end_at := p_start_at + make_interval(mins => v_duration);

  if exists (
    select 1 from public.service_bookings b
    where b.store_id = v_store_id
      and b.status in ('requested', 'confirmed', 'in_progress')
      and (b.starts_at - make_interval(mins =>
            case when coalesce(b.travel_required,false)
              then coalesce(b.travel_drive_minutes,0) + coalesce(b.travel_buffer_minutes,15)
              else 0 end)) < v_end_at
      and b.ends_at > (p_start_at - make_interval(mins => v_travel_minutes))
  ) then
    raise exception 'That time conflicts with another appointment or its travel window. Please choose another time.';
  end if;

  v_reference := 'BK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.service_bookings (
    store_id, product_id, booking_reference, brand_code, service_name,
    customer_name, customer_email, customer_phone, starts_at, ends_at, customer_note,
    customer_address, travel_origin_address, travel_distance_km, travel_drive_minutes,
    travel_buffer_minutes, travel_required
  ) values (
    v_store_id, p_service_product_id, v_reference, v_brand_code, v_service_name,
    btrim(p_customer_name), lower(btrim(p_customer_email)), nullif(btrim(p_customer_phone), ''),
    p_start_at, v_end_at, nullif(btrim(p_customer_note), ''),
    v_customer_address, case when v_travel_enabled then v_origin else null end,
    case when v_travel_enabled then p_travel_distance_km else null end,
    case when v_travel_enabled then p_travel_drive_minutes else null end,
    15, v_travel_enabled
  ) returning id into v_booking_id;

  return query select v_booking_id, v_reference, 'requested'::text;
end;
$$;

revoke all on function public.create_public_service_booking(text,uuid,text,text,text,text,timestamptz,text,text,numeric,integer) from public;
grant execute on function public.create_public_service_booking(text,uuid,text,text,text,text,timestamptz,text,text,numeric,integer) to anon, authenticated;

-- Disable the legacy public signature so travel-enabled stores cannot bypass address capture.
revoke all on function public.create_public_service_booking(text,uuid,text,text,text,text,timestamptz,text) from public, anon, authenticated;
