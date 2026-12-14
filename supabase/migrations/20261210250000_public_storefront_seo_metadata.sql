-- Expose only merchant-approved public SEO fields to the published storefront view.
-- Private store settings remain private; never expose the full settings JSONB.
create or replace view public.storefront_stores
with (security_invoker = true)
as
select
  id,
  name,
  slug,
  description,
  logo_url,
  favicon_url,
  currency,
  country_code,
  storefront_theme_id,
  storefront_appearance,
  jsonb_build_object(
    'title', case when jsonb_typeof(settings #> '{seo,title}') = 'string' then settings #>> '{seo,title}' else '' end,
    'description', case when jsonb_typeof(settings #> '{seo,description}') = 'string' then settings #>> '{seo,description}' else '' end,
    'noindex', case when settings #>> '{seo,noindex}' in ('true','false') then (settings #>> '{seo,noindex}')::boolean else false end,
    'socialImageUrl', case when jsonb_typeof(settings #> '{seo,socialImageUrl}') = 'string' then settings #>> '{seo,socialImageUrl}' else '' end
  ) as seo
from public.stores
where status = 'published';

grant select on public.storefront_stores to anon, authenticated;


-- Product metadata exposes only the two explicitly public SEO fields.
create or replace view public.storefront_products
with (security_invoker = true)
as
select
  p.id,
  p.store_id,
  p.name,
  p.slug,
  p.description,
  p.product_type,
  p.price,
  p.compare_at_price,
  p.category,
  p.is_taxable,
  p.weight_grams,
  jsonb_build_object(
    'title', case when jsonb_typeof(p.metadata #> '{seo,title}') = 'string' then p.metadata #>> '{seo,title}' else '' end,
    'description', case when jsonb_typeof(p.metadata #> '{seo,description}') = 'string' then p.metadata #>> '{seo,description}' else '' end
  ) as seo
from public.products p
join public.stores s on s.id = p.store_id
where p.status = 'published' and s.status = 'published';

grant select on public.storefront_products to anon, authenticated;
