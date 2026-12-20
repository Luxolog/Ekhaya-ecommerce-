-- Verify proposal ownership, insert policy and row isolation.
INSERT INTO public.elevate_proposals(store_id,owner_user_id,client_name,client_email,title,scope,total_amount)
VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','Client Two','client2@example.test','Owner Two Proposal','Private work',2500);
SET ROLE authenticated;
SET request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
INSERT INTO public.elevate_proposals(store_id,owner_user_id,client_name,client_email,title,scope,total_amount)
VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Client One','client1@example.test','Owner One Proposal','Own work',1500);
DO $$
DECLARE visible_count integer; changed_count integer;
BEGIN
 SELECT count(*) INTO visible_count FROM public.elevate_proposals;
 IF visible_count <> 1 THEN RAISE EXCEPTION 'RLS leak: owner sees % proposals, expected 1', visible_count; END IF;
 UPDATE public.elevate_proposals SET status='accepted' WHERE client_name='Client Two';
 GET DIAGNOSTICS changed_count = ROW_COUNT;
 IF changed_count <> 0 THEN RAISE EXCEPTION 'RLS failure: owner updated another merchant proposal'; END IF;
 BEGIN
  INSERT INTO public.elevate_proposals(store_id,owner_user_id,client_name,client_email,title,scope,total_amount)
  VALUES ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111','Intruder','intruder@example.test','Invalid proposal','Not allowed',10);
  RAISE EXCEPTION 'RLS failure: owner created proposal against another merchant store';
 EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Cross-owner proposal insert correctly rejected by RLS';
 END;
END $$;
RESET ROLE;
