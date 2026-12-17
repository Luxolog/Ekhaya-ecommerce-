\set ON_ERROR_STOP on

-- Run after the platform-admin overview/support migrations against the isolated
-- demo-store bootstrap, with its profiles/stores/auth.users tables present.
-- The harness must include profiles.platform_role and the store_subscriptions
-- columns used by the overview migration (created_at/current_period_end).

DO $$
DECLARE
  v_admin uuid := '11111111-1111-4111-8111-111111111111';
  v_merchant uuid := '33333333-3333-4333-8333-333333333333';
  v_store uuid := '44444444-4444-4444-8444-444444444444';
  v_result jsonb;
  v_audit_before bigint;
  v_audit_after bigint;
BEGIN
  INSERT INTO auth.users(id,email,email_confirmed_at)
  VALUES (v_merchant,'merchant-owner@example.co.za',now())
  ON CONFLICT (id) DO NOTHING;

  UPDATE public.profiles SET platform_role='admin' WHERE id=v_admin;
  IF NOT FOUND THEN
    INSERT INTO public.profiles(id,full_name,platform_role)
    VALUES (v_admin,'Platform Admin','admin');
  END IF;

  INSERT INTO public.profiles(id,full_name,platform_role)
  VALUES (v_merchant,'Ordinary Merchant','merchant')
  ON CONFLICT (id) DO UPDATE SET platform_role='merchant';

  INSERT INTO public.stores(id,owner_user_id,name,slug,status)
  VALUES (v_store,v_merchant,'RPC Acceptance Store','rpc-acceptance-store','draft')
  ON CONFLICT (id) DO UPDATE SET owner_user_id=excluded.owner_user_id;

  -- Admin overview should return this store, but not private store/customer fields.
  PERFORM set_config('request.jwt.claim.sub',v_admin::text,true);
  v_result := public.get_platform_admin_overview();
  IF NOT (v_result->'all_stores') @> jsonb_build_array(jsonb_build_object('id',v_store)) THEN
    RAISE EXCEPTION 'Admin overview did not include expected store';
  END IF;
  IF (v_result->'all_stores'->0) ? 'customer_records'
     OR (v_result->'all_stores'->0) ? 'payment_credentials' THEN
    RAISE EXCEPTION 'Overview exposed prohibited private fields';
  END IF;

  SELECT count(*) INTO v_audit_before
  FROM public.platform_admin_support_audit WHERE store_id=v_store;

  v_result := public.get_platform_admin_store_support(
    v_store,'Investigating merchant reported store setup issue'
  );
  IF v_result->>'id' <> v_store::text THEN
    RAISE EXCEPTION 'Support RPC returned incorrect store';
  END IF;
  IF v_result ? 'customer_records' OR v_result ? 'orders'
     OR v_result ? 'payment_credentials' OR v_result ? 'smtp_secret' THEN
    RAISE EXCEPTION 'Support RPC returned private data';
  END IF;

  SELECT count(*) INTO v_audit_after
  FROM public.platform_admin_support_audit WHERE store_id=v_store;
  IF v_audit_after <> v_audit_before + 1 THEN
    RAISE EXCEPTION 'One explicit support RPC call must create exactly one audit row';
  END IF;

  -- Invalid reasons must fail without logging a successful access.
  BEGIN
    PERFORM public.get_platform_admin_store_support(v_store,'short');
    RAISE EXCEPTION 'Short support reason was unexpectedly accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  SELECT count(*) INTO v_audit_after
  FROM public.platform_admin_support_audit WHERE store_id=v_store;
  IF v_audit_after <> v_audit_before + 1 THEN
    RAISE EXCEPTION 'Invalid support reason created an audit row';
  END IF;

  -- Non-admin must be rejected by the database function, not merely the UI.
  PERFORM set_config('request.jwt.claim.sub',v_merchant::text,true);
  BEGIN
    PERFORM public.get_platform_admin_overview();
    RAISE EXCEPTION 'Non-admin overview access unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.get_platform_admin_store_support(
      v_store,'Merchant attempting unauthorized support inspection'
    );
    RAISE EXCEPTION 'Non-admin support access unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- Unauthenticated calls must fail at the RPC layer.
  PERFORM set_config('request.jwt.claim.sub','',true);
  BEGIN
    PERFORM public.get_platform_admin_overview();
    RAISE EXCEPTION 'Unauthenticated overview access unexpectedly succeeded';
  EXCEPTION WHEN sqlstate '28000' THEN NULL;
  END;
  BEGIN
    PERFORM public.get_platform_admin_store_support(
      v_store,'Unauthenticated user attempting support access'
    );
    RAISE EXCEPTION 'Unauthenticated support access unexpectedly succeeded';
  EXCEPTION WHEN sqlstate '28000' THEN NULL;
  END;
END $$;

-- Function execute grants must not expose either RPC to anon.
DO $$
BEGIN
  IF has_function_privilege('anon','public.get_platform_admin_overview()','EXECUTE') THEN
    RAISE EXCEPTION 'anon can execute platform admin overview RPC';
  END IF;
  IF has_function_privilege('anon','public.get_platform_admin_store_support(uuid,text)','EXECUTE') THEN
    RAISE EXCEPTION 'anon can execute platform admin support RPC';
  END IF;
END $$;
