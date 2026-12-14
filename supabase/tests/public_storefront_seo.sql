-- Public storefront SEO exposure and privacy regression.
begin;

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='storefront_stores' and column_name='seo'
  ) then
    raise exception 'Published storefront view is missing its SEO metadata column.';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='storefront_products' and column_name='seo'
  ) then
    raise exception 'Published product view is missing its SEO metadata column.';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='storefront_stores' and column_name='settings'
  ) or exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='storefront_products' and column_name='metadata'
  ) then
    raise exception 'Private store settings or full product metadata leaked into a public view.';
  end if;
  if not has_column_privilege('anon','public.storefront_stores','seo','SELECT')
     or not has_column_privilege('anon','public.storefront_products','seo','SELECT') then
    raise exception 'Anonymous storefront visitors must be able to read the approved SEO fields.';
  end if;
  if has_column_privilege('anon','public.stores','settings','SELECT')
     or has_column_privilege('anon','public.products','metadata','SELECT') then
    raise exception 'Anonymous visitors must not read private store settings or product metadata.';
  end if;
  if not (pg_get_viewdef('public.storefront_stores'::regclass) ilike '%status%published%') then
    raise exception 'Public store SEO view must remain restricted to published stores.';
  end if;
  if not (pg_get_viewdef('public.storefront_products'::regclass) ilike '%status%published%') then
    raise exception 'Public product SEO view must remain restricted to published products and stores.';
  end if;
  raise notice 'Public storefront SEO exposure and privacy checks passed.';
end;
$$;

rollback;
