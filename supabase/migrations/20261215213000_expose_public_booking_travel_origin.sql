-- Expose only the configured travel origin for published stores.
-- No merchant-private settings beyond the explicitly approved public origin are returned.
create or replace function public.get_public_service_booking_origin(p_store_slug text)
returns table(enabled boolean, origin_address text, origin_label text)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    coalesce((s.settings->'booking_travel'->>'enabled')::boolean, false),
    nullif(btrim(s.settings->'booking_travel'->>'origin_address'), ''),
    coalesce(nullif(btrim(s.settings->'booking_travel'->>'origin_label'), ''), 'Office / business address')
  from public.stores s
  where s.slug = lower(btrim(p_store_slug))
    and s.status = 'published'
  limit 1;
$$;

revoke all on function public.get_public_service_booking_origin(text) from public;
grant execute on function public.get_public_service_booking_origin(text) to anon, authenticated;
