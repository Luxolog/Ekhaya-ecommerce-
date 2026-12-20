\set ON_ERROR_STOP on
UPDATE public.store_subscriptions
SET plan_code='starter', status='active'
WHERE user_id='11111111-1111-4111-8111-111111111111';

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.store_subscriptions WHERE user_id='11111111-1111-4111-8111-111111111111' AND plan_code='starter' AND status='active') THEN
    RAISE EXCEPTION 'Expected bootstrap merchant subscription is missing';
  END IF;
END $$;

DO $$
DECLARE
  v_owner uuid := '11111111-1111-4111-8111-111111111111';
  v_store public.stores%rowtype;
  v_blueprint jsonb := '{
    "businessName":"Luxolo Test Shop",
    "businessDescription":"Merchant-confirmed draft description",
    "homepageHeadline":"Welcome to our shop",
    "homepageIntro":"Draft homepage copy for merchant review",
    "themeRecommendation":"minimal",
    "primaryColor":"#112233",
    "categories":["Clothing"],
    "pages":[{"title":"About","purpose":"Tell visitors about the business","draftCopy":"Draft only"}],
    "productDrafts":[{"name":"Sample item","description":"Draft description","category":"Clothing","price":null}],
    "merchantQuestions":["Confirm business contact details"]
  }'::jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub',v_owner::text,true);
  SELECT * INTO v_store FROM public.create_luxolo_draft_store(
    'Luxolo Test Shop','luxolo-test-shop','Merchant-confirmed draft description',v_blueprint
  );
  IF v_store.id IS NULL OR v_store.status <> 'draft' THEN
    RAISE EXCEPTION 'Luxolo did not create an unpublished draft store';
  END IF;
  IF v_store.settings->>'luxolo_draft_status' <> 'merchant_reviewed'
     OR v_store.settings->'luxolo_draft' <> v_blueprint THEN
    RAISE EXCEPTION 'Reviewed blueprint was not saved intact';
  END IF;
  IF v_store.storefront_theme_id <> 'minimal'
     OR v_store.storefront_appearance->>'accent' <> '#112233' THEN
    RAISE EXCEPTION 'Theme or accent settings were not applied';
  END IF;
  IF EXISTS (SELECT 1 FROM public.products WHERE store_id=v_store.id) THEN
    RAISE EXCEPTION 'Luxolo unexpectedly created live products';
  END IF;

  BEGIN
    PERFORM public.create_luxolo_draft_store('Over quota','over-quota','Description',v_blueprint);
    RAISE EXCEPTION 'Store quota was bypassed';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'Your current plan store limit has been reached' THEN RAISE; END IF;
  END;

  BEGIN
    PERFORM public.create_luxolo_draft_store('Bad theme','bad-theme','Description',
      jsonb_set(v_blueprint,'{themeRecommendation}','"not-a-theme"'::jsonb));
    RAISE EXCEPTION 'Invalid theme was accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL;
  END;

  BEGIN
    PERFORM public.create_luxolo_draft_store('Bad slug','Bad Slug','Description',v_blueprint);
    RAISE EXCEPTION 'Invalid slug was accepted';
  EXCEPTION WHEN SQLSTATE '22023' THEN NULL;
  END;
END $$;

DO $$
BEGIN
  IF has_function_privilege('anon','public.create_luxolo_draft_store(text,text,text,jsonb)','EXECUTE') THEN
    RAISE EXCEPTION 'Anonymous users can create Luxolo stores';
  END IF;
  IF NOT has_function_privilege('authenticated','public.create_luxolo_draft_store(text,text,text,jsonb)','EXECUTE') THEN
    RAISE EXCEPTION 'Authenticated merchants cannot call the Luxolo draft RPC';
  END IF;
END $$;
