-- Exercise owner-only access and insert policy using the authenticated role.
INSERT INTO public.elevate_site_audits(store_id,owner_user_id,website_url,score,report)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','https://owner-two.example.test',70,'{"summary":"other owner"}'::jsonb);
SET ROLE authenticated;
SET request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
INSERT INTO public.elevate_site_audits(store_id,owner_user_id,website_url,score,report)
VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','https://owner-one.example.test',90,'{"summary":"own report"}'::jsonb);
DO $$
DECLARE visible_count integer;
BEGIN
 SELECT count(*) INTO visible_count FROM public.elevate_site_audits;
 IF visible_count <> 1 THEN RAISE EXCEPTION 'RLS leak: owner can see % audit rows, expected exactly 1', visible_count; END IF;
 BEGIN
  INSERT INTO public.elevate_site_audits(store_id,owner_user_id,website_url,score,report)
  VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','https://unauthorized.example.test',10,'{}'::jsonb);
  RAISE EXCEPTION 'RLS failure: authenticated owner inserted another owner audit';
 EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Cross-owner insert correctly rejected by RLS';
 END;
END $$;
RESET ROLE;
