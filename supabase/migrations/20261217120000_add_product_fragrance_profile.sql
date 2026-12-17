-- Structured fragrance notes are optional product metadata and remain merchant/store scoped.
-- Safe additive migration; do not apply to production without the normal release approval.
alter table public.products
  add column if not exists fragrance_profile jsonb not null default '{}'::jsonb;

alter table public.products
  add constraint products_fragrance_profile_object_check
  check (jsonb_typeof(fragrance_profile) = 'object');

create or replace view public.storefront_products
with (security_invoker = true)
as
select
  id, store_id, name, slug, description, product_type, price,
  compare_at_price, category, is_taxable, weight_grams,
  fragrance_profile
from public.products
where status = 'published';

grant select on public.storefront_products to anon, authenticated;
