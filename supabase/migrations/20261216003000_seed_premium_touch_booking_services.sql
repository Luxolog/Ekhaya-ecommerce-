-- Seed the Premium Touch pilot service catalogue for owner review.
-- Services remain draft and prices remain zero until the merchant confirms pricing.
-- This migration is committed to the pilot branch only; it is not applied to the shared database.

do $$
declare
  v_store_id uuid;
begin
  select id into v_store_id
  from public.stores
  where id = '615f3b33-49b6-49bd-b2e1-30bf76a2d9c1'
    and slug = 'premium-touch-cleaners';

  if v_store_id is null then
    raise notice 'Premium Touch pilot store not present; skipping service seed.';
    return;
  end if;

  insert into public.products (
    store_id, name, slug, description, product_type, status, price,
    track_inventory, inventory_quantity, allow_backorder, is_taxable,
    metadata, category
  )
  values
    (v_store_id, 'Upholstery Cleaning', 'upholstery-cleaning',
     'Professional upholstery cleaning for sofas, chairs and fabric furniture. Appointment duration is an initial estimate; confirm before publishing.',
     'service', 'draft', 0, false, 0, false, false,
     jsonb_build_object('duration_minutes', 90, 'brand_code', 'premium_touch', 'price_pending_confirmation', true),
     'Upholstery Cleaning'),
    (v_store_id, 'Carpet Cleaning', 'carpet-cleaning',
     'Carpet cleaning for homes and business premises. Appointment duration is an initial estimate; confirm before publishing.',
     'service', 'draft', 0, false, 0, false, false,
     jsonb_build_object('duration_minutes', 90, 'brand_code', 'premium_touch', 'price_pending_confirmation', true),
     'Carpet Cleaning'),
    (v_store_id, 'Domestic Cleaning', 'domestic-cleaning',
     'Domestic cleaning for homes and apartments. Appointment duration is an initial estimate; confirm before publishing.',
     'service', 'draft', 0, false, 0, false, false,
     jsonb_build_object('duration_minutes', 120, 'brand_code', 'premium_touch', 'price_pending_confirmation', true),
     'Domestic Cleaning'),
    (v_store_id, 'Commercial Cleaning', 'commercial-cleaning',
     'Commercial cleaning for offices, shops and business premises. Appointment duration is an initial estimate; confirm before publishing.',
     'service', 'draft', 0, false, 0, false, false,
     jsonb_build_object('duration_minutes', 120, 'brand_code', 'premium_touch', 'price_pending_confirmation', true),
     'Commercial Cleaning'),
    (v_store_id, 'Black Race Sneaker Wash', 'black-race-sneaker-wash',
     'Specialist sneaker cleaning and care from the Black Race Sneaker Wash brand. Appointment duration is an initial estimate; confirm before publishing.',
     'service', 'draft', 0, false, 0, false, false,
     jsonb_build_object('duration_minutes', 60, 'brand_code', 'black_race', 'price_pending_confirmation', true),
     'Sneaker Care')
  on conflict (store_id, slug) do update
    set description = excluded.description,
        product_type = 'service',
        metadata = coalesce(public.products.metadata, '{}'::jsonb) || excluded.metadata,
        category = excluded.category,
        updated_at = now();
end;
$$;
