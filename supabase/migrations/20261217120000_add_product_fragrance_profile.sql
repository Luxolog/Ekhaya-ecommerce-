-- Safely add the public fragrance profile projection while preserving the
-- existing storefront_products view columns and order.
-- Existing products without metadata.fragrance_profile return SQL NULL.
-- Apply only through the approved migration/release process; do not run on live
-- production without explicit release approval.

do $$
declare
  view_definition text;
begin
  select pg_get_viewdef('public.storefront_products'::regclass, true)
    into view_definition;

  if view_definition is null then
    raise exception 'public.storefront_products view does not exist; refusing to replace an unknown schema';
  end if;

  if position('fragrance_profile' in view_definition) > 0 then
    raise notice 'storefront_products already references fragrance_profile; migration is a no-op';
  else
    execute $view$
      create or replace view public.storefront_products
      with (security_invoker = true)
      as
      select
        id, store_id, name, slug, description, product_type, price,
        compare_at_price, category, is_taxable, weight_grams,
        metadata -> 'fragrance_profile' as fragrance_profile
      from public.products
      where status = 'published'
    $view$;
  end if;
end $$;

grant select on public.storefront_products to anon, authenticated;
