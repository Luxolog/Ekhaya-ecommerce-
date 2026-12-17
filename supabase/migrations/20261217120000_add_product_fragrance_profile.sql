-- Fragrance profile is stored in products.metadata.fragrance_profile by the merchant editor.
-- Keep the public view aligned with that existing JSON metadata field; no duplicate column.
-- Apply only through the approved database migration/release process.
--
-- IMPORTANT: this is a CREATE OR REPLACE VIEW migration. PostgreSQL requires the
-- existing view's columns to remain in their current order and keeps existing
-- grants/ownership. This migration appends fragrance_profile to the public
-- projection (rather than inserting it mid-view), reducing compatibility risk
-- for consumers that use positional view definitions. Verify against the
-- canonical main migration history before applying to any shared database.
create or replace view public.storefront_products
with (security_invoker = true)
as
select
  id, store_id, name, slug, description, product_type, price,
  compare_at_price, category, is_taxable, weight_grams,
  metadata -> 'fragrance_profile' as fragrance_profile
from public.products
where status = 'published';

grant select on public.storefront_products to anon, authenticated;
