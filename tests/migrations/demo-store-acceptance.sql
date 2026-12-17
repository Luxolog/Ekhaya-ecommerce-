\set ON_ERROR_STOP on
DO $$
DECLARE
  v_owner uuid := '11111111-1111-4111-8111-111111111111';
  v_demo_user uuid := '22222222-2222-4222-8222-222222222222';
  v_store uuid;
  v_preview_hash text := repeat('b',64);
  v_allowed boolean;
  i integer;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', v_owner::text, true);
  SELECT (public.create_demo_store('Acceptance Demo','acceptance-demo','Test store',NULL)).id INTO v_store;
  IF v_store IS NULL THEN RAISE EXCEPTION 'Demo store creation failed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.demo_store_registry WHERE store_id=v_store AND status='active') THEN
    RAISE EXCEPTION 'New demo store registry row missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.list_demo_stores() WHERE store_id=v_store) THEN
    RAISE EXCEPTION 'Platform owner cannot list demo store';
  END IF;

  INSERT INTO auth.users(id,email,raw_app_meta_data)
  VALUES (v_demo_user,'demo-acceptance@demo.ekhaya.invalid','{"account_type":"demo_merchant"}'::jsonb);
  PERFORM public.register_demo_username(v_store,v_demo_user,'acceptance.demo','demo-acceptance@demo.ekhaya.invalid',v_owner);
  IF public.resolve_demo_username('ACCEPTANCE.DEMO') <> 'demo-acceptance@demo.ekhaya.invalid' THEN
    RAISE EXCEPTION 'Username lookup failed or was not case-insensitive';
  END IF;

  PERFORM public.create_demo_preview_token(v_preview_hash,v_store,v_owner,now()+interval '1 day');
  IF public.resolve_demo_preview_token(v_preview_hash) <> v_store THEN
    RAISE EXCEPTION 'Active preview token did not resolve';
  END IF;
  PERFORM public.revoke_demo_preview_tokens(v_store,v_owner);
  IF public.resolve_demo_preview_token(v_preview_hash) IS NOT NULL THEN
    RAISE EXCEPTION 'Revoked preview token still resolves';
  END IF;

  FOR i IN 1..10 LOOP
    v_allowed := public.consume_demo_login_attempt(repeat('a',64));
    IF NOT v_allowed THEN RAISE EXCEPTION 'Rate limiter blocked an allowed attempt %',i; END IF;
  END LOOP;
  IF public.consume_demo_login_attempt(repeat('a',64)) THEN
    RAISE EXCEPTION 'Rate limiter allowed an eleventh attempt';
  END IF;

  -- A manager cannot publish or change store membership privileges.
  PERFORM set_config('request.jwt.claim.sub', v_demo_user::text, true);
  BEGIN
    UPDATE public.stores SET status='published' WHERE id=v_store;
    RAISE EXCEPTION 'Manager unexpectedly changed publication status';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
DO $$
DECLARE v_changed integer;
BEGIN
  UPDATE public.store_members SET role='owner'
   WHERE store_id=(SELECT id FROM public.stores WHERE slug='acceptance-demo')
     AND user_id='22222222-2222-4222-8222-222222222222';
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 0 THEN RAISE EXCEPTION 'Manager unexpectedly escalated store membership'; END IF;
END $$;
COMMIT;

DO $$
DECLARE
  v_demo_user uuid := '22222222-2222-4222-8222-222222222222';
  v_store uuid;
BEGIN
  SELECT id INTO v_store FROM public.stores WHERE slug='acceptance-demo';
  PERFORM set_config('request.jwt.claim.sub', v_demo_user::text, true);
  UPDATE auth.users SET email='merchant@example.co.za', email_confirmed_at=now(), raw_user_meta_data='{"full_name":"Demo Merchant","phone":"+27123456789"}'::jsonb WHERE id=v_demo_user;
  PERFORM public.claim_demo_store_after_email_verification();
  IF NOT EXISTS (SELECT 1 FROM public.stores WHERE id=v_store AND owner_user_id=v_demo_user) THEN RAISE EXCEPTION 'Verified demo claim did not transfer store ownership'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.demo_store_registry WHERE store_id=v_store AND status='converted') THEN RAISE EXCEPTION 'Demo registry was not converted after claim'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.store_members WHERE store_id=v_store AND user_id=v_demo_user AND role='owner') THEN RAISE EXCEPTION 'Claimed merchant owner membership missing'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=v_demo_user AND full_name='Demo Merchant') THEN RAISE EXCEPTION 'Merchant profile was not created from verified claim'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.store_subscriptions WHERE user_id=v_demo_user AND plan_code='free' AND status='active') THEN RAISE EXCEPTION 'Free subscription was not created for claimed merchant'; END IF;
  -- Verify the converted merchant is recognised by store access helpers.
  IF NOT public.is_store_member(v_store) THEN
    RAISE EXCEPTION 'Verified merchant cannot access claimed store as a member';
  END IF;
  IF NOT public.is_store_manager(v_store) THEN
    RAISE EXCEPTION 'Verified merchant cannot manage claimed store';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', v_owner::text, true);
  IF public.is_store_member(v_store) OR public.is_store_manager(v_store) THEN
    RAISE EXCEPTION 'Previous demo owner retained store access after verified ownership claim';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', v_demo_user::text, true);
  IF public.resolve_demo_username('acceptance.demo') IS NOT NULL THEN RAISE EXCEPTION 'Claimed username remained available for temporary login'; END IF;
END $$;

DO $$
BEGIN
  IF has_function_privilege('anon','public.resolve_demo_username(text)','EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous users can resolve demo usernames';
  END IF;
  IF has_function_privilege('authenticated','public.register_demo_username(uuid,uuid,text,text,uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated users can register demo usernames directly';
  END IF;
  IF has_function_privilege('anon','public.consume_demo_login_attempt(text)','EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous users can call the internal rate limiter directly';
  END IF;
  IF has_function_privilege('authenticated','public.create_demo_preview_token(text,uuid,uuid,timestamptz)','EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated users can create preview tokens directly';
  END IF;
END $$;
