-- Keep database theme validation aligned with the storefront theme registry.
ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS stores_storefront_theme_id_check;

ALTER TABLE public.stores
  ADD CONSTRAINT stores_storefront_theme_id_check
  CHECK (storefront_theme_id = ANY (ARRAY[
    'minimal'::text,
    'luxury'::text,
    'boutique'::text,
    'retail'::text,
    'beauty'::text,
    'driving'::text,
    'insurance'::text,
    'household'::text
  ]));
