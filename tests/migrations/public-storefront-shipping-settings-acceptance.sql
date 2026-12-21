\\set ON_ERROR_STOP on
insert into public.stores(id,slug,status,currency,settings) values
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','public-shipping-view','published','ZAR',
  '{"shipping":{"enabled":true,"method":"flat_rate","fee":65,"free_threshold":400,"delivery_name":"Courier delivery","notes":"Delivery takes 2–4 business days"}}'),
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','unpublished-shipping-view','draft','ZAR',
  '{"shipping":{"enabled":true,"method":"flat_rate","fee":99}}');

DO $$
DECLARE
 v record;
BEGIN
 if not has_table_privilege('anon','public.storefront_shipping_settings','select') then
  raise exception 'Anonymous storefront shipping settings SELECT is not granted';
 end if;
 select * into v from public.storefront_shipping_settings where store_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
 if not found or v.enabled is not true or v.method<>'flat_rate' or v.fee<>65
    or v.free_threshold<>400 or v.delivery_name<>'Courier delivery'
    or v.notes<>'Delivery takes 2–4 business days' then
  raise exception 'Published shipping settings view did not expose expected public fields';
 end if;
 if exists(select 1 from public.storefront_shipping_settings where store_id='dddddddd-dddd-4ddd-8ddd-dddddddddddd') then
  raise exception 'Unpublished store must not appear in public shipping settings';
 end if;
 if exists(select 1 from information_schema.columns where table_schema='public' and table_name='storefront_shipping_settings' and column_name='settings') then
  raise exception 'Public shipping view must not expose full private settings JSON';
 end if;
END $$;
