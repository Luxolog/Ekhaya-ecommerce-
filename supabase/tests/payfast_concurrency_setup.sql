-- Committed fixtures for genuine multi-session PayFast concurrency checks.
-- Run only against the disposable local CI database. Cleanup is performed by the paired shell script.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('f1000000-0000-4000-8000-000000000001','authenticated','authenticated','payfast-race-owner@example.invalid','',now(),'{}'::jsonb,'{}'::jsonb,now(),now());

insert into public.stores (id, owner_user_id, name, slug, currency, status)
values ('f1000000-0000-4000-8000-000000000002','f1000000-0000-4000-8000-000000000001','PayFast Race Store','payfast-race-store','ZAR','published');

alter table public.products disable trigger enforce_product_plan_limits;
insert into public.products (id,store_id,name,slug,status,price,track_inventory,inventory_quantity,allow_backorder)
values
('f1000000-0000-4000-8000-000000000003','f1000000-0000-4000-8000-000000000002','Duplicate confirmation fixture','duplicate-confirmation','published',50,true,8,false),
('f1000000-0000-4000-8000-000000000004','f1000000-0000-4000-8000-000000000002','Payment race fixture','payment-race','published',50,true,8,false);
alter table public.products enable trigger enforce_product_plan_limits;

insert into public.orders (id,store_id,status,payment_status,currency,subtotal,grand_total,customer_email)
values
('f1000000-0000-4000-8000-000000000011','f1000000-0000-4000-8000-000000000002','pending','unpaid','ZAR',100,100,'race-customer-1@example.invalid'),
('f1000000-0000-4000-8000-000000000012','f1000000-0000-4000-8000-000000000002','pending','unpaid','ZAR',100,100,'race-customer-2@example.invalid');

insert into public.order_items (order_id,product_id,product_name,quantity,unit_price,line_total)
values
('f1000000-0000-4000-8000-000000000011','f1000000-0000-4000-8000-000000000003','Duplicate confirmation fixture',2,50,100),
('f1000000-0000-4000-8000-000000000012','f1000000-0000-4000-8000-000000000004','Payment race fixture',2,50,100);

insert into public.payment_transactions (id,store_id,order_id,provider,amount,currency,status,provider_payload)
values
('f1000000-0000-4000-8000-000000000021','f1000000-0000-4000-8000-000000000002','f1000000-0000-4000-8000-000000000011','payfast',100,'ZAR','pending','{"merchant_payment_id":"ci-race-duplicate"}'::jsonb),
('f1000000-0000-4000-8000-000000000022','f1000000-0000-4000-8000-000000000002','f1000000-0000-4000-8000-000000000012','payfast',100,'ZAR','pending','{"merchant_payment_id":"ci-race-confirm-fail"}'::jsonb);
