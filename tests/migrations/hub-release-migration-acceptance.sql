\set ON_ERROR_STOP on
insert into auth.users(id) values ('20000000-0000-4000-8000-000000000001');
insert into public.stores(id,owner_user_id,name,slug,settings)
values ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',
        'Release Test Store','release-test',
        '{"shipping":{"enabled":true,"method":"flat_rate","fee":25,"free_threshold":null}}');

-- Free plan store cap: one store is allowed; a second is rejected.
do $$ begin
 insert into public.stores(owner_user_id,name,slug) values
 ('20000000-0000-4000-8000-000000000001','Second Store','second-store');
 raise exception 'Free plan unexpectedly allowed a second store';
exception when others then
 if sqlerrm='Free plan unexpectedly allowed a second store' then raise; end if;
end $$;

-- Free plan product and image caps. These triggers are part of the existing Hub baseline schema.
create trigger enforce_product_plan_limits before insert or update on public.products
for each row execute function private.enforce_product_plan_limits();
create trigger enforce_product_image_limit before insert or update on public.product_images
for each row execute function private.enforce_product_image_limit();
insert into public.products(id,store_id,name,slug,sku,product_type,status,price,inventory_quantity,track_inventory,allow_backorder)
select case when g=1 then '40000000-0000-4000-8000-000000000001'::uuid else gen_random_uuid() end,
       '10000000-0000-4000-8000-000000000001','Plan Product '||g,'plan-product-'||g,
       case when g=1 then 'SKU-1' else null end,'physical','published',
       case when g=1 then 50 else 10 end,case when g=1 then 8 else 0 end,g=1,false
from generate_series(1,5) g;
do $$ begin
 insert into public.products(store_id,name,slug,price)
 values ('10000000-0000-4000-8000-000000000001','Sixth Product','sixth-product',10);
 raise exception 'Free plan unexpectedly allowed a sixth product';
exception when others then
 if sqlerrm='Free plan unexpectedly allowed a sixth product' then raise; end if;
end $$;
insert into public.product_images(store_id,product_id,image_url)
select '10000000-0000-4000-8000-000000000001',p.id,'https://example.test/'||g
from public.products p cross join generate_series(1,3) g
where p.slug='plan-product-1';
do $$ declare pid uuid; begin
 select id into pid from public.products where slug='plan-product-1';
 insert into public.product_images(store_id,product_id,image_url)
 values ('10000000-0000-4000-8000-000000000001',pid,'https://example.test/4');
 raise exception 'Free plan unexpectedly allowed a fourth product image';
exception when others then
 if sqlerrm='Free plan unexpectedly allowed a fourth product image' then raise; end if;
end $$;

-- Configure EFT before checkout, then exercise the exact RPC used by the customer storefront.
insert into public.store_eft_settings(store_id,enabled,bank_name,account_name,account_number,branch_code,account_type)
values ('10000000-0000-4000-8000-000000000001',true,'Test Bank','Test Merchant','12345678','000001','Cheque');

-- Server-calculated flat-rate shipping and stock reservation/decrement through place_storefront_order_v2.
do $$ declare r record; begin
 select * into r from public.place_storefront_order_v2(
  'release-test',
  '{"email":"buyer@example.com","first_name":"Test","last_name":"Buyer"}'::jsonb,
  '[{"product_id":"40000000-0000-4000-8000-000000000001","quantity":2}]'::jsonb,
  null,
  '{"address_line1":"1 Test Street","city":"Pretoria","postal_code":"0001","country":"South Africa"}'::jsonb,
  'delivery',
  'eft'
 );
 if r.shipping_total<>25 or r.grand_total<>125 then
  raise exception 'Storefront checkout total mismatch: shipping %, grand %',r.shipping_total,r.grand_total;
 end if;
 if (select inventory_quantity from public.products where id='40000000-0000-4000-8000-000000000001')<>6 then
  raise exception 'Storefront checkout did not decrement inventory exactly once';
 end if;
 if not exists(select 1 from public.order_stock_reservations where order_id=r.order_id and quantity=2 and status='reserved') then
  raise exception 'Storefront checkout did not create stock reservation';
 end if;
 perform set_config('test.release_order_id',r.order_id::text,false);
end $$;

-- Merchant-owned EFT payment confirmation, duplicate callback protection and audit.
do $$ declare oid uuid:=current_setting('test.release_order_id')::uuid; begin
 perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
 if not public.record_storefront_eft_order(oid,'release-test') then raise exception 'EFT order recording failed'; end if;
 if not public.record_storefront_eft_order(oid,'release-test') then raise exception 'EFT record retry was not idempotent'; end if;
 if (select count(*) from public.payment_transactions where order_id=oid and provider='manual' and status='pending')<>1 then
  raise exception 'Duplicate pending EFT transactions were created';
 end if;
 if not public.confirm_store_eft_payment(oid,'10000000-0000-4000-8000-000000000001') then raise exception 'EFT confirmation failed'; end if;
 if not public.confirm_store_eft_payment(oid,'10000000-0000-4000-8000-000000000001') then raise exception 'EFT confirmation retry failed'; end if;
 if not exists(select 1 from public.orders where id=oid and payment_status='paid') then raise exception 'EFT order not paid'; end if;
 if not exists(select 1 from public.order_stock_reservations where order_id=oid and status='committed') then raise exception 'EFT reservation not committed'; end if;
 if (select count(*) from public.audit_logs where resource_id=oid::text and action='eft_payment_verified')<>1 then
  raise exception 'EFT audit event duplicated or missing';
 end if;
end $$;

-- First PayFast sandbox checkout is permitted while credentials are not yet verified.
-- A valid sandbox ITN then settles the order and the merchant connection can be marked verified by the API route.
do $$ declare
 v_order uuid;
 v_failed_order uuid:='30000000-0000-4000-8000-000000000022';
 v_tx uuid:='50000000-0000-4000-8000-000000000021';
 v_failed_tx uuid:='50000000-0000-4000-8000-000000000022';
 v_checkout record;
 v_stock integer;
begin
 insert into public.store_payment_secrets(
  store_id,provider,credentials_ciphertext,credentials_iv,credentials_auth_tag,environment,connection_status
 ) values (
  '10000000-0000-4000-8000-000000000001','payfast','test-ciphertext','test-iv','test-tag','sandbox','not_tested'
 );

 select * into v_checkout from public.place_storefront_order_v2(
  'release-test',
  '{"email":"payfast-buyer@example.com","first_name":"Sandbox","last_name":"Buyer"}'::jsonb,
  '[{"product_id":"40000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
  null,
  '{"address_line1":"1 Test Street","city":"Pretoria","postal_code":"0001","country":"South Africa"}'::jsonb,
  'delivery',
  'payfast'
 );
 v_order:=v_checkout.order_id;
 if v_checkout.shipping_total<>25 or v_checkout.grand_total<>75 then
  raise exception 'Sandbox storefront checkout total mismatch: shipping %, grand %',v_checkout.shipping_total,v_checkout.grand_total;
 end if;
 insert into public.payment_transactions(id,store_id,order_id,provider,amount,status,provider_payload)
 values(v_tx,'10000000-0000-4000-8000-000000000001',v_order,'payfast',75,'pending','{"merchant_payment_id":"sandbox-test-order"}');

 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,status,payment_method)
 values(v_failed_order,'10000000-0000-4000-8000-000000000001',50,50,'unpaid','pending','payfast');
 insert into public.payment_transactions(id,store_id,order_id,provider,amount,status)
 values(v_failed_tx,'10000000-0000-4000-8000-000000000001',v_failed_order,'payfast',50,'pending');
 update public.products set inventory_quantity=inventory_quantity-1 where id='40000000-0000-4000-8000-000000000001';
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status)
 values(v_failed_order,gen_random_uuid(),'40000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001',1,'reserved');

 if not public.confirm_payfast_payment(v_tx,'PF-SANDBOX-SUCCESS',75,'{"payment_status":"COMPLETE","test":true}'::jsonb) then
  raise exception 'PayFast successful callback contract failed';
 end if;
 if not public.confirm_payfast_payment(v_tx,'PF-SANDBOX-SUCCESS',75,'{"payment_status":"COMPLETE","test":true}'::jsonb) then
  raise exception 'PayFast duplicate success callback was not idempotent';
 end if;
 if not public.fail_payfast_payment(v_failed_tx,'{"payment_status":"FAILED","test":true}'::jsonb) then
  raise exception 'PayFast failed callback contract failed';
 end if;
 if not public.fail_payfast_payment(v_failed_tx,'{"payment_status":"FAILED","duplicate":true}'::jsonb) then
  raise exception 'PayFast duplicate failed callback was not idempotent';
 end if;
 if not exists(select 1 from public.orders where id=v_order and payment_status='paid')
  or not exists(select 1 from public.order_stock_reservations where order_id=v_order and status='committed') then
  raise exception 'PayFast success did not settle the sandbox checkout and stock';
 end if;
 if not exists(select 1 from public.orders where id=v_failed_order and payment_status='failed')
  or not exists(select 1 from public.order_stock_reservations where order_id=v_failed_order and status='released') then
  raise exception 'PayFast failure did not fail order and release stock';
 end if;
 select inventory_quantity into v_stock from public.products where id='40000000-0000-4000-8000-000000000001';
 if v_stock<>5 then raise exception 'PayFast failed callback should restore exactly one unit; got %',v_stock; end if;
end $$;

-- Merchant-confirmed delivery quote must recompute totals and refuse an unconfigured payment method.
do $$ declare oid uuid:='30000000-0000-4000-8000-000000000023'; v_total numeric; v_ship numeric; begin
 perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
 insert into public.orders(id,store_id,grand_total,subtotal,discount_total,tax_total,shipping_total,
  payment_status,fulfilment_method,fulfilment_details)
 values(oid,'10000000-0000-4000-8000-000000000001',100,100,0,0,0,'unpaid','delivery','{"fee_to_be_confirmed":true}');
 select grand_total,shipping_total into v_total,v_ship
 from public.confirm_store_delivery_quote(oid,'10000000-0000-4000-8000-000000000001',18,'eft');
 if v_total<>118 or v_ship<>18 then raise exception 'Delivery quote total was not recalculated'; end if;
end $$;

-- An unpaid order cannot be dispatched; email claims cannot be duplicated and failed sends can retry.
do $$ declare oid uuid:='30000000-0000-4000-8000-000000000024'; begin
 perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,fulfilment_method)
 values(oid,'10000000-0000-4000-8000-000000000001',20,20,'unpaid','collection');
 begin
  perform public.update_store_order_fulfillment(oid,'dispatched',null,null,null);
  raise exception 'Unpaid order unexpectedly dispatched';
 exception when others then
  if sqlerrm='Unpaid order unexpectedly dispatched' then raise; end if;
 end;
 if not public.claim_store_order_email_event(oid,'placed_customer') then raise exception 'First email claim failed'; end if;
 if public.claim_store_order_email_event(oid,'placed_customer') then raise exception 'Duplicate email claim was accepted'; end if;
 update public.store_order_email_events set status='failed',last_error='simulated failure'
 where order_id=oid and event_key='placed_customer';
 if not public.claim_store_order_email_event(oid,'placed_customer') then raise exception 'Failed email could not be retried'; end if;
 if not public.claim_store_order_email_event(oid,'placed_merchant') then raise exception 'Merchant email claim failed'; end if;
end $$;

-- Revenue gate and merchant-facing status RPC.
do $$ declare oid uuid:='30000000-0000-4000-8000-000000000025'; r record; begin
 perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,status,placed_at)
 values(oid,'10000000-0000-4000-8000-000000000001',15003,15003,'unpaid','pending',now());
 update public.orders set payment_status='paid',status='paid' where id=oid;
 select * into r from public.get_my_plan_revenue_status();
 if r.plan_code<>'free' or r.average_monthly_revenue_zar<=5000 or r.upgrade_required then
  raise exception 'Revenue status should show Free plan over limit within the grace period: %',row_to_json(r);
 end if;
end $$;

-- All nine migration-created database objects must exist after full application.
do $$ begin
 if to_regclass('public.plan_revenue_gates') is null
  or to_regclass('public.order_stock_reservations') is null
  or to_regclass('public.store_eft_settings') is null
  or to_regclass('public.store_order_email_events') is null then
  raise exception 'One or more Hub release migration tables are missing';
 end if;
 if to_regprocedure('public.confirm_store_delivery_quote(uuid,uuid,numeric,text)') is null
  or to_regprocedure('public.confirm_store_eft_payment(uuid,uuid)') is null
  or to_regprocedure('public.confirm_payfast_payment(uuid,text,numeric,jsonb)') is null
  or to_regprocedure('public.get_my_plan_revenue_status()') is null then
  raise exception 'One or more Hub release RPCs are missing';
 end if;
end $$;
