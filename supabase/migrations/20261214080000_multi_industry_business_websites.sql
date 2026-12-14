-- Support non-commerce business websites without changing existing store behaviour.
alter table public.stores
  add column if not exists site_type text not null default 'store',
  add column if not exists industry text not null default 'general',
  add column if not exists website_content jsonb not null default '{}'::jsonb;

alter table public.stores
  drop constraint if exists stores_site_type_check;
alter table public.stores
  add constraint stores_site_type_check
  check (site_type in ('website','service','store'));

alter table public.stores
  drop constraint if exists stores_industry_check;
alter table public.stores
  add constraint stores_industry_check
  check (industry in ('general','professional_services','construction_trades','beauty_wellness','education_training','driving_school','insurance_finance','health_wellness','hospitality_tourism','retail','nonprofit'));

alter table public.stores
  drop constraint if exists stores_website_content_object_check;
alter table public.stores
  add constraint stores_website_content_object_check
  check (jsonb_typeof(website_content) = 'object');

-- Expose only the dedicated public website content, never the private settings JSON.
grant select (site_type, industry, website_content) on public.stores to anon;

-- The view owner reads the base row so anon does not need access to private
-- stores.settings. Keep the projection explicit and publish only published rows.
-- security_barrier prevents caller-supplied predicates from being pushed ahead
-- of the published-row filter. Do not add private columns to this view.
create or replace view public.storefront_stores
with (security_invoker = false, security_barrier = true)
as
select
  id, name, slug, description, logo_url, favicon_url, currency,
  country_code, storefront_theme_id, storefront_appearance,
  jsonb_build_object(
    'title', case when jsonb_typeof(settings #> '{seo,title}') = 'string' then settings #>> '{seo,title}' else '' end,
    'description', case when jsonb_typeof(settings #> '{seo,description}') = 'string' then settings #>> '{seo,description}' else '' end,
    'noindex', case when settings #>> '{seo,noindex}' in ('true','false') then (settings #>> '{seo,noindex}')::boolean else false end,
    'socialImageUrl', case when jsonb_typeof(settings #> '{seo,socialImageUrl}') = 'string' then settings #>> '{seo,socialImageUrl}' else '' end
  ) as seo,
  site_type,
  website_content,
  industry
from public.stores
where status = 'published';

grant select on public.storefront_stores to anon, authenticated;
