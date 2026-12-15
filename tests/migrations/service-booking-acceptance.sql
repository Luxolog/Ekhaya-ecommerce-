do $$
declare
  v_store uuid := '11111111-1111-4111-8111-111111111111';
  v_owner uuid := '22222222-2222-4222-8222-222222222222';
  v_product uuid := '33333333-3333-4333-8333-333333333333';
  v_date date := (now() at time zone 'Africa/Johannesburg')::date + 1;
  v_start timestamptz;
  v_travel_start timestamptz;
  v_nontravel_start timestamptz;
  v_booking uuid;
  v_count integer;
  v_origin text;
begin
  insert into public.stores(id,owner_user_id,name,slug,timezone,status,settings)
  values(v_store,v_owner,'Pilot Cleaners','pilot-cleaners','Africa/Johannesburg','published',
    '{"booking_travel":{"enabled":true,"origin_address":"12 Main Road, East London, South Africa","origin_label":"Office / business address"}}'::jsonb);
  select origin_address into v_origin from public.get_public_service_booking_origin('pilot-cleaners');
  if v_origin <> '12 Main Road, East London, South Africa' then
    raise exception 'Public booking origin did not return the merchant office address';
  end if;

  insert into public.products(id,store_id,name,product_type,status,metadata)
  values(v_product,v_store,'Sneaker deep clean','service','published','{"duration_minutes":60,"brand_code":"black_race"}');
  insert into public.service_booking_hours(store_id,weekday,opens_at,closes_at,slot_interval_minutes)
  values(v_store,extract(dow from v_date)::smallint,'00:00','23:59',30);

  select slot_start into v_start
  from public.get_public_service_booking_slots('pilot-cleaners',v_product,v_date)
  order by slot_start limit 1;
  if v_start is null then raise exception 'Expected an available future slot'; end if;

  if (select count(*) from public.get_public_service_booking_slots('pilot-cleaners',v_product,v_date)) < 10 then
    raise exception 'Expected service availability to reflect the configured 60-minute duration';
  end if;

  select booking_id into v_booking
  from public.create_public_service_booking(
    'pilot-cleaners',v_product,'black_race','Pilot Customer','pilot@example.com','0800000000',
    v_start,'Test booking'
  );
  if v_booking is null then raise exception 'Booking was not created'; end if;

  select count(*) into v_count
  from public.get_public_service_booking_slots('pilot-cleaners',v_product,v_date)
  where slot_start=v_start;
  if v_count <> 0 then raise exception 'Booked slot was not removed from availability'; end if;

  begin
    perform * from public.create_public_service_booking(
      'pilot-cleaners',v_product,'black_race','Second Customer','second@example.com',null,
      v_start,null
    );
    raise exception 'Duplicate booking unexpectedly succeeded';
  exception when others then
    if sqlerrm = 'Duplicate booking unexpectedly succeeded' then raise; end if;
  end;

  -- Travel-aware booking persists immutable customer and office address snapshots.
  select slot_start into v_travel_start
  from public.get_public_service_booking_slots('pilot-cleaners',v_product,v_date)
  where slot_start > v_start + interval '2 hours'
  order by slot_start limit 1;
  if v_travel_start is null then raise exception 'Expected a later slot for travel booking'; end if;

  select booking_id into v_booking
  from public.create_public_service_booking(
    'pilot-cleaners',v_product,'black_race','Travel Customer','travel@example.com','0811111111',
    v_travel_start,'Travel snapshot test','45 Oxford Street, East London, South Africa',12.4,22
  );
  if not exists (
    select 1 from public.service_bookings b
    where b.id=v_booking
      and b.customer_address='45 Oxford Street, East London, South Africa'
      and b.travel_origin_address='12 Main Road, East London, South Africa'
      and b.travel_distance_km=12.4
      and b.travel_drive_minutes=22
      and b.travel_buffer_minutes=15
      and b.travel_required=true
  ) then raise exception 'Travel booking snapshot was not persisted correctly'; end if;

  -- Customer service addresses must also be retained when route estimates are disabled.
  update public.stores
  set settings=jsonb_set(settings,'{booking_travel,enabled}','false'::jsonb,true)
  where id=v_store;
  select slot_start into v_nontravel_start
  from public.get_public_service_booking_slots('pilot-cleaners',v_product,v_date)
  order by slot_start desc limit 1;
  if v_nontravel_start is null then raise exception 'Expected an available non-travel test slot'; end if;

  select booking_id into v_booking
  from public.create_public_service_booking(
    'pilot-cleaners',v_product,'black_race','Address Only Customer','address-only@example.com','0822222222',
    v_nontravel_start,'Non-travel address retention test',
    '77 Oxford Street, East London, South Africa',null,null
  );
  if not exists (
    select 1 from public.service_bookings b
    where b.id=v_booking
      and b.customer_address='77 Oxford Street, East London, South Africa'
      and b.travel_required=false
      and b.travel_origin_address is null
      and b.travel_distance_km is null
      and b.travel_drive_minutes is null
  ) then raise exception 'Customer address was not retained when travel estimates were disabled'; end if;

  perform set_config('request.jwt.claim.sub',v_owner::text,true);
  execute 'set local role authenticated';
  select count(*) into v_count from public.service_bookings where store_id=v_store;
  if v_count <> 3 then raise exception 'Store owner cannot read own bookings'; end if;

  perform set_config('request.jwt.claim.sub','44444444-4444-4444-8444-444444444444',true);
  select count(*) into v_count from public.service_bookings where store_id=v_store;
  if v_count <> 0 then raise exception 'Unrelated tenant can read booking'; end if;
  execute 'reset role';
end $$;
