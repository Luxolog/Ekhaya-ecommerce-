-- Give Scale access to the complete 200-preset storefront theme library.
-- Keep the eight original theme IDs available for stores using legacy selections.
UPDATE public.plans
SET theme_access = ARRAY['minimal','retail','luxury','boutique','beauty','driving','insurance','household']
  || ARRAY(SELECT 'preset-' || lpad(n::text, 3, '0') FROM generate_series(1, 200) AS n),
    advanced_theme_customization = true
WHERE code = 'scale';
