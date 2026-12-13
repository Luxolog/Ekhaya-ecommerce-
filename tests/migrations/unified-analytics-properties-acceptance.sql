DO $$
DECLARE
  v_store_id uuid;
  v_owner_id uuid := gen_random_uuid();
  v_property public.analytics_properties%rowtype;
  v_event jsonb;
  v_count integer;
  v_status text;
BEGIN
  IF has_function_privilege('anon', 'public.is_elevate_prospect_domain_verified(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anonymous role must not execute prospect domain verification';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.is_elevate_prospect_domain_verified(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service_role must execute prospect domain verification';
  END IF;
  IF NOT has_function_privilege('anon', 'public.record_property_analytics_event(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'anonymous role must be able to submit consent-based analytics events';
  END IF;

  INSERT INTO public.stores(name, slug, owner_user_id)
  VALUES ('Analytics smoke store', 'analytics-smoke-store', v_owner_id)
  RETURNING id INTO v_store_id;

  SELECT * INTO v_property
  FROM public.analytics_properties
  WHERE store_id = v_store_id AND property_kind = 'hub_store';

  IF NOT FOUND OR v_property.tracking_status <> 'pending_consent' THEN
    RAISE EXCEPTION 'store insert did not create a pending analytics property';
  END IF;

  INSERT INTO public.store_domains(store_id, domain, verification_status, is_primary, verified_at)
  VALUES (v_store_id, 'shop.example.test', 'verified', true, now());

  SELECT * INTO v_property
  FROM public.analytics_properties
  WHERE store_id = v_store_id AND property_kind = 'hub_store';

  IF v_property.canonical_url <> 'https://shop.example.test' THEN
    RAISE EXCEPTION 'verified primary domain did not update analytics canonical URL';
  END IF;

  v_event := jsonb_build_object(
    'event_id', gen_random_uuid()::text,
    'visitor_id', gen_random_uuid()::text,
    'session_id', gen_random_uuid()::text,
    'event_type', 'page_view',
    'page_path', '/',
    'origin', 'https://shop.example.test',
    'property_key', v_property.public_key::text,
    'consent_granted', true,
    'device_class', 'desktop',
    'page_title', 'Analytics smoke test'
  );

  PERFORM public.record_property_analytics_event(v_event);
  PERFORM public.record_property_analytics_event(v_event);

  SELECT count(*) INTO v_count
  FROM public.website_analytics_events
  WHERE property_id = v_property.id;

  IF v_count <> 1 THEN
    RAISE EXCEPTION 'event ingestion is not idempotent; expected 1 event, got %', v_count;
  END IF;

  BEGIN
    PERFORM public.record_property_analytics_event(
      jsonb_set(v_event, '{consent_granted}', 'false'::jsonb)
    );
    RAISE EXCEPTION 'expected consent rejection did not occur';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'analytics consent required' THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.record_property_analytics_event(
      jsonb_set(v_event, '{origin}', '"https://attacker.example"'::jsonb)
    );
    RAISE EXCEPTION 'expected origin rejection did not occur';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'analytics origin mismatch' THEN RAISE; END IF;
  END;

  DELETE FROM public.stores WHERE id = v_store_id;

  SELECT tracking_status INTO v_status
  FROM public.analytics_properties
  WHERE id = v_property.id;

  IF v_status <> 'revoked' THEN
    RAISE EXCEPTION 'deleted store analytics property was not revoked';
  END IF;
END;
$$;
