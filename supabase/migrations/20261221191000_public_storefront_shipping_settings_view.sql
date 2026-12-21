-- Expose only the published storefront's public delivery configuration.
-- Do not grant anonymous access to the stores.settings JSON document itself.
create or replace view public.storefront_shipping_settings
with (security_barrier = true)
as
select
  s.id as store_id,
  coalesce((s.settings #>> '{shipping,enabled}')::boolean, false) as enabled,
  coalesce(s.settings #>> '{shipping,method}', 'quote') as method,
  greatest(0, coalesce((s.settings #>> '{shipping,fee}')::numeric, 0)) as fee,
  nullif(s.settings #>> '{shipping,free_threshold}', '')::numeric as free_threshold,
  coalesce(nullif(trim(s.settings #>> '{shipping,delivery_name}'), ''), 'Delivery') as delivery_name,
  coalesce(s.settings #>> '{shipping,notes}', '') as notes
from public.stores s
where s.status = 'published';

grant select on public.storefront_shipping_settings to anon, authenticated;
