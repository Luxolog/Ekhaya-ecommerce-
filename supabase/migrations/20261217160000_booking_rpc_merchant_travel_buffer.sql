-- M8 validation fix: persist the merchant-configured travel buffer into booking conflicts.
-- Replaces the trusted submission RPC with an explicit validated buffer parameter.
-- Apply only in a disposable/test database after reviewing the full booking migration chain.
-- M2 booking submission: atomic, server-validated creation.
-- Route-duration estimation is injected by a trusted server-only caller.
-- Never expose this RPC to anon or authenticated browser clients.
create or replace function public.create_service_booking_trusted(
  p_store_id uuid, p_service_product_id uuid, p_customer_name text,
  p_customer_email text, p_customer_phone text, p_customer_address text,
  p_starts_at timestamptz, p_travel_required boolean,
  p_travel_drive_minutes integer, p_travel_estimate_provider text,
  p_travel_estimate_reference text, p_travel_buffer_minutes integer, p_customer_note text default null
)
returns uuid language plpgsql security definer
set search_path to 'pg_catalog','public'
as $function$
declare
  v_store public.stores%rowtype;
  v_service public.products%rowtype;
  v_duration integer;
  v_ends_at timestamptz;
  v_travel_buffer integer := coalesce(p_travel_buffer_minutes, 15);
  v_booking_id uuid;
  v_weekday smallint;
  v_local_date date;
  v_local_time time;
  v_open time;
  v_close time;
  v_interval integer;
  v_timezone text;
begin
  if p_customer_name is null or length(btrim(p_customer_name)) < 2
     or p_customer_email is null or p_customer_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
     or p_customer_address is null or length(btrim(p_customer_address)) < 8
     or p_starts_at is null then
    raise exception 'Please provide valid contact details, address and appointment time.' using errcode = '22023';
  end if;

  if v_travel_buffer < 0 or v_travel_buffer > 120 then\n    raise exception 'Travel buffer must be between 0 and 120 minutes.' using errcode = '22023';\n  end if;\n\n  if p_travel_required and (p_travel_drive_minutes is null
      or p_travel_drive_minutes < 0 or p_travel_drive_minutes > 600
      or coalesce(btrim(p_travel_estimate_provider),'') = ''
      or coalesce(btrim(p_travel_estimate_reference),'') = '') then
    raise exception 'Travel estimate unavailable. Please try another address or time.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_store_id::text, 0));
  select * into v_store from public.stores where id=p_store_id and status='published';
  if not found then raise exception 'Store is unavailable.' using errcode = '22023'; end if;
  select * into v_service from public.products
   where id=p_service_product_id and store_id=p_store_id
     and status='published' and product_type in ('service','booking');
  if not found then raise exception 'Service is unavailable.' using errcode = '22023'; end if;

  v_timezone := coalesce(nullif(v_store.timezone,''),'Africa/Johannesburg');
  v_duration := case when coalesce(v_service.metadata->>'duration_minutes','') ~ '^[0-9]{1,3}$'
    then (v_service.metadata->>'duration_minutes')::integer else 60 end;
  if v_duration < 15 or v_duration > 480 then
    raise exception 'Service duration is invalid.' using errcode = '22023';
  end if;
  v_ends_at := p_starts_at + make_interval(mins => v_duration);
  v_local_date := (p_starts_at at time zone v_timezone)::date;
  v_local_time := (p_starts_at at time zone v_timezone)::time;
  v_weekday := extract(dow from v_local_date)::smallint;

  select h.opens_at,h.closes_at,h.slot_interval_minutes into v_open,v_close,v_interval
  from public.service_booking_hours h
  where h.store_id=p_store_id and h.weekday=v_weekday and h.is_active;
  if v_open is null or v_close is null or v_interval is null or v_interval < 1
     or v_local_time < v_open
     or v_ends_at > ((v_local_date + v_close) at time zone v_timezone)
     or mod(extract(epoch from (p_starts_at - ((v_local_date + v_open) at time zone v_timezone)))::integer, v_interval * 60) <> 0 then
    raise exception 'Selected appointment is outside the available schedule.' using errcode = '22023';
  end if;

  if exists(select 1 from public.service_booking_blackouts x
    where x.store_id=p_store_id and x.starts_at < v_ends_at and x.ends_at > p_starts_at) then
    raise exception 'Selected appointment is blocked.' using errcode = '23P01';
  end if;

  if exists(select 1 from public.service_bookings b
    where b.store_id=p_store_id and b.status in ('requested','confirmed','in_progress')
      and (b.starts_at - make_interval(mins => case when b.travel_required
          then coalesce(b.travel_drive_minutes,0)+b.travel_buffer_minutes else 0 end)) < v_ends_at
      and b.ends_at > p_starts_at) then
    raise exception 'Selected appointment is no longer available.' using errcode = '23P01';
  end if;

  if p_travel_required and exists(select 1 from public.service_bookings b
    where b.store_id=p_store_id and b.status in ('requested','confirmed','in_progress')
      and b.ends_at > (p_starts_at - make_interval(mins => p_travel_drive_minutes + v_travel_buffer))
      and b.starts_at < p_starts_at) then
    raise exception 'Insufficient travel time from the previous appointment.' using errcode = '23P01';
  end if;

  insert into public.service_bookings(
    store_id,service_product_id,customer_name,customer_email,customer_phone,
    customer_address,customer_address_private,starts_at,ends_at,status,
    travel_required,travel_drive_minutes,travel_buffer_minutes,
    travel_estimate_provider,travel_estimate_reference,travel_estimated_at,customer_note
  ) values (
    p_store_id,p_service_product_id,btrim(p_customer_name),lower(btrim(p_customer_email)),
    nullif(btrim(p_customer_phone),''),btrim(p_customer_address),
    jsonb_build_object('address',btrim(p_customer_address)),
    p_starts_at,v_ends_at,'requested',p_travel_required,
    case when p_travel_required then p_travel_drive_minutes else null end,
    v_travel_buffer,nullif(btrim(p_travel_estimate_provider),''),
    nullif(btrim(p_travel_estimate_reference),''),
    case when p_travel_required then now() else null end,
    nullif(btrim(p_customer_note),'')
  ) returning id into v_booking_id;
  return v_booking_id;
end;
$function$;

revoke all on function public.create_service_booking_trusted(uuid,uuid,text,text,text,text,timestamptz,boolean,integer,text,text,integer,text) from public, anon, authenticated;\ngrant execute on function public.create_service_booking_trusted(uuid,uuid,text,text,text,text,timestamptz,boolean,integer,text,text,integer,text) to service_role;
comment on function public.create_service_booking_trusted(uuid,uuid,text,text,text,text,timestamptz,boolean,integer,text,text,integer,text)
is 'Trusted backend-only booking creation. Caller must obtain route duration from a trusted server-side provider; never invoke from browser.';
