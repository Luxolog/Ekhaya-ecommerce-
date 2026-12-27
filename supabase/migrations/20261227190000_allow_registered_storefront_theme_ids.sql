-- Store themes are registered in the application registry and expand frequently.
-- Keep the database guard for safe identifier format, not a stale hard-coded subset.
ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS stores_storefront_theme_id_check;

ALTER TABLE public.stores
  ADD CONSTRAINT stores_storefront_theme_id_check
  CHECK (storefront_theme_id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$');
