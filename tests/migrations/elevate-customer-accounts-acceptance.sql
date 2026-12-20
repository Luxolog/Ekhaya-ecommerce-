-- Customer accounts and statement acceptance checks
-- Run in isolated CI schema after proposals, invoice/sales and invoice payment migrations.
INSERT INTO public.elevate_proposals(store_id,owner_user_id,client_name,client_email,title,scope,total_amount,status)
VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Customer One','Client@One.example.test','First Proposal','Scope A',1000,'accepted'),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','Customer One','client@one.example.test','Second Proposal','Scope B',2500,'accepted'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','Customer Two','two@example.test','Other Proposal','Private',700,'accepted');

-- Create invoices and sales records directly to test account aggregation.
INSERT INTO public.elevate_invoices(proposal_id,store_id,owner_user_id,client_name,client_email,title,scope,subtotal,tax_amount,total_amount,status)
SELECT id,store_id,owner_user_id,client_name,client_email,title,scope,total_amount,0,total_amount,'issued'
FROM public.elevate_proposals
WHERE client_email IN ('Client@One.example.test','client@one.example.test','two@example.test')
ON CONFLICT(proposal_id) DO NOTHING;

INSERT INTO public.elevate_invoice_payments(invoice_id,store_id,owner_user_id,amount,payment_date,reference)
SELECT id,store_id,owner_user_id,500,current_date,'deposit'
FROM public.elevate_invoices WHERE client_email='Client@One.example.test';

-- Reapply migration; must not duplicate normalized customers.
\i supabase/migrations/20261220110000_elevate_customer_accounts_statements.sql

DO $$
DECLARE customer_count integer; total_invoiced numeric; total_paid numeric; total_due numeric;
BEGIN
 SELECT count(*) INTO customer_count FROM public.elevate_customers WHERE store_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND lower(email)='client@one.example.test';
 IF customer_count <> 1 THEN RAISE EXCEPTION 'Customer seed normalization/dedup failed; count=%',customer_count; END IF;
 SELECT invoiced_total,paid_total,outstanding_balance INTO total_invoiced,total_paid,total_due
 FROM public.elevate_customer_account_summary WHERE store_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' AND lower(email)='client@one.example.test';
 IF total_invoiced <> 3500 THEN RAISE EXCEPTION 'Expected 3500 invoiced, got %',total_invoiced; END IF;
 IF total_paid <> 500 THEN RAISE EXCEPTION 'Expected 500 paid, got %',total_paid; END IF;
 IF total_due <> 3000 THEN RAISE EXCEPTION 'Expected 3000 outstanding, got %',total_due; END IF;
END $$;

SET ROLE authenticated;
SET request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
DO $$
DECLARE visible_count integer; other_count integer;
BEGIN
 SELECT count(*) INTO visible_count FROM public.elevate_customers;
 SELECT count(*) INTO other_count FROM public.elevate_customer_account_summary WHERE owner_user_id='22222222-2222-4222-8222-222222222222';
 IF visible_count <> 1 THEN RAISE EXCEPTION 'RLS expected only owner-one customer; visible=%',visible_count; END IF;
 IF other_count <> 0 THEN RAISE EXCEPTION 'RLS leak in customer account summary'; END IF;
END $$;
RESET ROLE;
