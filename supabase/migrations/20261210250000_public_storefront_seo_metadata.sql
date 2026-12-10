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
