-- RoboGirls merchant onboarding seed for the shared Ekhaya Digital multi-merchant platform.
-- Creates an unpublished draft under the existing platform owner; no separate app/service,
-- live domain/DNS change, payment credentials, product prices, or inventory are added.
-- Merchant products are intentionally left empty until verified product data is supplied.

ALTER TABLE public.stores
  DROP CONSTRAINT IF EXISTS stores_storefront_theme_id_check;

ALTER TABLE public.stores
  ADD CONSTRAINT stores_storefront_theme_id_check
  CHECK (storefront_theme_id = ANY (ARRAY[
    'minimal'::text, 'luxury'::text, 'boutique'::text, 'retail'::text,
    'beauty'::text, 'driving'::text, 'insurance'::text, 'household'::text,
    'robogirls'::text
  ]));

WITH platform_owner AS (
  SELECT id FROM auth.users
  WHERE lower(email) = lower('luxolog@ekhayatech.co.za')
  LIMIT 1
),
new_store AS (
  INSERT INTO public.stores (
    owner_user_id, name, slug, description, status, currency, country_code,
    timezone, settings, storefront_theme_id, storefront_appearance, industry
  )
  SELECT
    id, 'RoboGirls', 'robogirls',
    'RoboGirls fashion and accessories. Merchant catalogue, prices and stock are pending confirmation.',
    'draft', 'ZAR', 'ZA', 'Africa/Johannesburg',
    jsonb_build_object('merchant_onboarding_status','setup','custom_domain_requested','robogirls.co.za'),
    'robogirls',
    jsonb_build_object(
      'headline', 'Style made for every little personality.',
      'accent', '#8B36B5',
      'background', '#FFF5FB',
      'text', '#32133F',
      'secondary_accent', '#F5C842'
    ),
    'fashion'
  FROM platform_owner
  ON CONFLICT (slug) DO NOTHING
  RETURNING id, owner_user_id
)
INSERT INTO public.demo_store_registry (store_id, created_by, status, notes)
SELECT id, owner_user_id, 'active',
       'RoboGirls merchant setup draft; convert to merchant account after onboarding and verification.'
FROM new_store
ON CONFLICT (store_id) DO NOTHING;

INSERT INTO public.collections (store_id, name, slug, description, is_published, position)
SELECT s.id, c.name, c.slug, c.description, false, c.position
FROM public.stores s
CROSS JOIN (VALUES
  ('T-Shirts','t-shirts','RoboGirls T-shirt collection; product styles, age ranges, prices and stock to be added.',1),
  ('Tracksuits','tracksuits','RoboGirls tracksuit collection; product styles, age ranges, prices and stock to be added.',2),
  ('Accessories','accessories','RoboGirls accessories; items, sizes, prices and stock to be added.',3),
  ('Dresses','dresses','RoboGirls dresses; styles, age ranges, prices and stock to be added.',4)
) AS c(name,slug,description,position)
WHERE s.slug = 'robogirls'
ON CONFLICT (store_id, slug) DO NOTHING;
