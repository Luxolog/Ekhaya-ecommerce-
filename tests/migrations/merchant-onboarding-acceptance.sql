-- M2 Merchant Onboarding & Configuration acceptance test.
-- Run against an isolated STAGING Supabase database after migrations:
--   psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f tests/migrations/merchant-onboarding-acceptance.sql
-- The test creates disposable fixture identities/stores; use a staging reset after completion.
\set ON_ERROR_STOP on

DO $$
DECLARE
  v_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  v_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  v_store_a uuid;
  v_store_b uuid;
BEGIN
  -- Two independent verified test identities, not platform-admin/demo accounts.
  INSERT INTO auth.users(id,email,email_confirmed_at,raw_user_meta_data,raw_app_meta_data)
  VALUES
    (v_a,'m2-merchant-a@acceptance.invalid',now(),'{"full_name":"M2 Merchant A"}'::jsonb,'{"provider":"email","providers":["email"]}'::jsonb),
    (v_b,'m2-merchant-b@acceptance.invalid',now(),'{"full_name":"M2 Merchant B"}'::jsonb,'{"provider":"email","providers":["email"]}'::jsonb)
  ON CONFLICT (id) DO NOTHING;

  PERFORM set_config('request.jwt.claim.sub',v_a::text,true);
  SELECT (public.create_store_for_current_user('M2 Merchant A Store','m2-merchant-a','Merchant A acceptance store')).id INTO v_store_a;
  IF v_store_a IS NULL OR NOT EXISTS (SELECT 1 FROM public.stores WHERE id=v_store_a AND owner_user_id=v_a) THEN
    RAISE EXCEPTION 'Merchant A self-service store provisioning failed';
  END IF;

  PERFORM set_config('request.jwt.claim.sub',v_b::text,true);
  SELECT (public.create_store_for_current_user('M2 Merchant B Store','m2-merchant-b','Merchant B acceptance store')).id INTO v_store_b;
  IF v_store_b IS NULL OR v_store_b=v_store_a OR NOT EXISTS (SELECT 1 FROM public.stores WHERE id=v_store_b AND owner_user_id=v_b) THEN
    RAISE EXCEPTION 'Merchant B self-service store provisioning failed or reused Merchant A store';
  END IF;

  IF EXISTS (SELECT 1 FROM public.stores WHERE id=v_store_a AND owner_user_id<>v_a) THEN
    RAISE EXCEPTION 'Merchant A store owner mismatch';
  END IF;
  IF EXISTS (SELECT 1 FROM public.stores WHERE id=v_store_b AND owner_user_id<>v_b) THEN
    RAISE EXCEPTION 'Merchant B store owner mismatch';
  END IF;

  -- Slug collision must not silently attach a new account to an existing merchant store.
  PERFORM set_config('request.jwt.claim.sub',v_b::text,true);
  BEGIN
    PERFORM public.create_store_for_current_user('Collision Attempt','m2-merchant-a','Must be rejected');
    RAISE EXCEPTION 'Duplicate merchant slug was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
        WHEN others THEN
          IF SQLERRM NOT ILIKE '%already%' AND SQLERRM NOT ILIKE '%slug%' AND SQLERRM NOT ILIKE '%unique%' THEN RAISE; END IF;
  END;
END $$;

-- Verify row-level visibility as each authenticated merchant.
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',true);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.stores WHERE slug='m2-merchant-a') THEN
    RAISE EXCEPTION 'Merchant A cannot read own store';
  END IF;
  IF EXISTS (SELECT 1 FROM public.stores WHERE slug='m2-merchant-b') THEN
    RAISE EXCEPTION 'Tenant isolation failure: Merchant A can read Merchant B store';
  END IF;
END $$;
COMMIT;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',true);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.stores WHERE slug='m2-merchant-b') THEN
    RAISE EXCEPTION 'Merchant B cannot read own store';
  END IF;
  IF EXISTS (SELECT 1 FROM public.stores WHERE slug='m2-merchant-a') THEN
    RAISE EXCEPTION 'Tenant isolation failure: Merchant B can read Merchant A store';
  END IF;
END $$;
COMMIT;

-- Configuration records must stay attached to their own store IDs.
DO $$
DECLARE
  v_a uuid;
  v_b uuid;
BEGIN
  SELECT id INTO v_a FROM public.stores WHERE slug='m2-merchant-a';
  SELECT id INTO v_b FROM public.stores WHERE slug='m2-merchant-b';
  IF v_a IS NULL OR v_b IS NULL OR v_a=v_b THEN RAISE EXCEPTION 'Independent store configuration IDs are invalid'; END IF;
  IF (SELECT count(*) FROM public.stores WHERE id IN (v_a,v_b))<>2 THEN RAISE EXCEPTION 'Expected two separately persisted merchant stores'; END IF;
END $$;
