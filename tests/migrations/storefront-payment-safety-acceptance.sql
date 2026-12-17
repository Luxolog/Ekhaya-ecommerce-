\set ON_ERROR_STOP on
do $$
declare
 v_store uuid := '10000000-0000-4000-8000-000000000001';
 v_owner uuid := '20000000-0000-4000-8000-000000000001';
 v_order uuid := '30000000-0000-4000-8000-000000000001';
 v_product uuid := '40000000-0000-4000-8000-000000000001';
 v_payfast_order uuid := '30000000-0000-4000-8000-000000000002';
 v_payfast_tx uuid := '50000000-0000-4000-8000-000000000002';
 v_manual_count integer;
 v_stock integer;
 v_status text;
begin
 insert into public.stores(id,owner_user_id,name,slug) values(v_store,v_owner,'Test Store','test-store') on conflict (id) do nothing;
 insert into public.store_eft_settings(store_id,enabled) values(v_store,true) on conflict (store_id) do update set enabled=true;
 insert into public.orders(id,store_id,grand_total,payment_method) values(v_order,v_store,150,'eft');
 insert into public.products(id,store_id,name,inventory_quantity) values(v_product,v_store,'Test Product',8);
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status)
 values(v_order,gen_random_uuid(),v_product,v_store,2,'reserved');

 if not public.record_storefront_eft_order(v_order,'test-store') then
   raise exception 'EFT order recording failed';
 end if;
 if not public.record_storefront_eft_order(v_order,'test-store') then
   raise exception 'Repeated EFT order recording should be idempotent';
 end if;
 select count(*) into v_manual_count from public.payment_transactions
 where order_id=v_order and provider='manual' and status='pending';
 if v_manual_count <> 1 then raise exception 'Expected exactly one pending EFT transaction, got %',v_manual_count; end if;
 if not exists(select 1 from public.order_stock_reservations where order_id=v_order and expires_at > now() + interval '23 hours') then
   raise exception 'EFT stock reservation was not extended to 24 hours';
 end if;

 perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000099',true);
 begin
   perform public.confirm_store_eft_payment(v_order,v_store);
   raise exception 'Unauthorized user unexpectedly verified EFT payment';
 exception when others then
   if sqlerrm = 'Unauthorized user unexpectedly verified EFT payment' then raise; end if;
 end;

 perform set_config('request.jwt.claim.sub',v_owner::text,true);
 if not public.confirm_store_eft_payment(v_order,v_store) then raise exception 'Merchant EFT confirmation failed'; end if;
 if not public.confirm_store_eft_payment(v_order,v_store) then raise exception 'Repeated EFT confirmation should be idempotent'; end if;
 if not exists(select 1 from public.orders where id=v_order and payment_status='paid') then raise exception 'EFT order not marked paid'; end if;
 if not exists(select 1 from public.payment_transactions where order_id=v_order and provider='manual' and status='succeeded') then raise exception 'EFT transaction not settled'; end if;
 if not exists(select 1 from public.order_stock_reservations where order_id=v_order and status='committed') then raise exception 'EFT stock reservation not committed'; end if;
 if (select count(*) from public.audit_logs where resource_id=v_order::text and action='eft_payment_verified') <> 1 then
   raise exception 'Expected one EFT verification audit record';
 end if;

 insert into public.orders(id,store_id,grand_total,payment_method) values(v_payfast_order,v_store,75,'payfast');
 insert into public.payment_transactions(id,store_id,order_id,provider,amount,status,provider_payload)
 values(v_payfast_tx,v_store,v_payfast_order,'payfast',75,'pending','{}');
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status)
 values(v_payfast_order,gen_random_uuid(),v_product,v_store,2,'reserved');
 if not public.fail_payfast_payment(v_payfast_tx,'{"reason":"test failure"}'::jsonb) then
   raise exception 'First failed PayFast callback was not accepted';
 end if;
 if not public.fail_payfast_payment(v_payfast_tx,'{"reason":"duplicate callback"}'::jsonb) then
   raise exception 'Repeated failed PayFast callback should be idempotent';
 end if;
 select inventory_quantity into v_stock from public.products where id=v_product;
 if v_stock <> 10 then raise exception 'Stock should be restored once to 10, got %',v_stock; end if;
 select status into v_status from public.order_stock_reservations where order_id=v_payfast_order;
 if v_status <> 'released' then raise exception 'PayFast reservation should be released, got %',v_status; end if;
 if not exists(select 1 from public.orders where id=v_payfast_order and payment_status='failed') then
   raise exception 'Failed PayFast order was not marked failed';
 end if;
end $$;


-- Delivery quote confirmation, EFT collection and unpaid fulfilment guard.
do $$
declare
 v_store uuid := '10000000-0000-4000-8000-000000000001';
 v_owner uuid := '20000000-0000-4000-8000-000000000001';
 v_quote_order uuid := '30000000-0000-4000-8000-000000000003';
 v_cancel_order uuid := '30000000-0000-4000-8000-000000000005';
 v_total numeric;
 v_shipping numeric;
 v_method text;
 v_status text;
 v_stock integer;
begin
 update public.store_eft_settings
 set enabled=true, bank_name='Test Bank', account_name='Test Merchant', account_number='12345678'
 where store_id=v_store;

 insert into public.orders(
   id,store_id,grand_total,subtotal,discount_total,tax_total,shipping_total,
   payment_method,fulfilment_method,fulfilment_details
 ) values (
   v_quote_order,v_store,90,100,10,0,0,null,'delivery','{"fee_to_be_confirmed":true}'::jsonb
 );

 perform set_config('request.jwt.claim.sub',v_owner::text,true);
 select grand_total,shipping_total,payment_method
 into v_total,v_shipping,v_method
 from public.confirm_store_delivery_quote(v_quote_order,v_store,25,'eft');
 if v_total<>115 or v_shipping<>25 or v_method<>'eft' then
   raise exception 'Delivery quote totals or payment method incorrect: total %, shipping %, method %',v_total,v_shipping,v_method;
 end if;

 -- A repeated request with the exact same fee and method must recover the
 -- committed quote; a different fee or method must never overwrite it.
 select grand_total,shipping_total,payment_method
 into v_total,v_shipping,v_method
 from public.confirm_store_delivery_quote(v_quote_order,v_store,25,'eft');
 if v_total<>115 or v_shipping<>25 or v_method<>'eft' then
   raise exception 'Idempotent quote retry changed the confirmed order values';
 end if;
 begin
   perform public.confirm_store_delivery_quote(v_quote_order,v_store,30,'eft');
   raise exception 'A retry unexpectedly changed the already confirmed delivery fee';
 exception when others then
   if sqlerrm='A retry unexpectedly changed the already confirmed delivery fee' then raise; end if;
 end;
 if exists(select 1 from public.orders where id=v_quote_order and fulfilment_details->>'fee_to_be_confirmed'='true') then
   raise exception 'Delivery quote should be marked confirmed';
 end if;

 if not public.record_storefront_eft_order(v_quote_order,'test-store') then
   raise exception 'EFT recording after quote confirmation failed';
 end if;
 if not public.confirm_store_eft_payment(v_quote_order,v_store) then
   raise exception 'EFT settlement after quote confirmation failed';
 end if;
 perform public.update_store_order_fulfillment(v_quote_order,'dispatched',null,null,null);
 select status into v_status from public.orders where id=v_quote_order;
 if v_status<>'dispatched' then raise exception 'Paid order was not allowed to dispatch'; end if;

 update public.products set inventory_quantity=7 where id='40000000-0000-4000-8000-000000000001';
 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,fulfilment_method)
 values(v_cancel_order,v_store,30,30,'unpaid','collection');
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status)
 values(v_cancel_order,gen_random_uuid(),'40000000-0000-4000-8000-000000000001',v_store,3,'reserved');
 perform public.update_store_order_fulfillment(v_cancel_order,'cancelled',null,null,null);
 select inventory_quantity into v_stock from public.products where id='40000000-0000-4000-8000-000000000001';
 if v_stock<>10 then raise exception 'Cancelled unpaid order did not release stock exactly once: %',v_stock; end if;
 if not exists(select 1 from public.order_stock_reservations where order_id=v_cancel_order and status='released') then raise exception 'Cancelled order reservation not released'; end if;
 if not exists(select 1 from public.orders where id=v_cancel_order and payment_status='failed' and status='cancelled') then raise exception 'Cancelled unpaid order state not updated'; end if;

 insert into public.orders(
   id,store_id,grand_total,subtotal,payment_status,fulfilment_method
 ) values (
   '30000000-0000-4000-8000-000000000004',v_store,20,20,'unpaid','collection'
 );
 begin
   perform public.update_store_order_fulfillment('30000000-0000-4000-8000-000000000004','dispatched',null,null,null);
   raise exception 'Unpaid order unexpectedly dispatched';
 exception when others then
   if sqlerrm='Unpaid order unexpectedly dispatched' then raise; end if;
 end;
end $$;


-- Order email delivery claims are independently idempotent and retry failed/stale sends.
do $$
declare
 v_order uuid := '30000000-0000-4000-8000-000000000003';
begin
 if not public.claim_store_order_email_event(v_order,'placed_customer') then
   raise exception 'First customer email claim should succeed';
 end if;
 if public.claim_store_order_email_event(v_order,'placed_customer') then
   raise exception 'A recent pending customer email claim must not be duplicated';
 end if;
 update public.store_order_email_events
 set status='failed',last_error='simulated SMTP failure'
 where order_id=v_order and event_key='placed_customer';
 if not public.claim_store_order_email_event(v_order,'placed_customer') then
   raise exception 'Failed customer email should be retryable';
 end if;
 update public.store_order_email_events
 set status='sent',last_error=null
 where order_id=v_order and event_key='placed_customer';
 if public.claim_store_order_email_event(v_order,'placed_customer') then
   raise exception 'A sent customer email must not be duplicated';
 end if;
 if not public.claim_store_order_email_event(v_order,'placed_merchant') then
   raise exception 'Merchant notification should have an independent event claim';
 end if;
 if has_function_privilege('anon','public.claim_store_order_email_event(uuid,text)','EXECUTE')
    or has_function_privilege('authenticated','public.claim_store_order_email_event(uuid,text)','EXECUTE')
    or not has_function_privilege('service_role','public.claim_store_order_email_event(uuid,text)','EXECUTE') then
   raise exception 'Order email claim must be restricted to service_role';
 end if;
end $$;


-- Verify the production stock-reservation migration creates reservations from checkout order items.
do $$
declare
 v_store uuid := '10000000-0000-4000-8000-000000000001';
 v_product uuid := '40000000-0000-4000-8000-000000000010';
 v_order uuid := '30000000-0000-4000-8000-000000000010';
 v_item uuid := '60000000-0000-4000-8000-000000000010';
begin
 insert into public.products(id,store_id,name,inventory_quantity,track_inventory,allow_backorder)
 values(v_product,v_store,'Tracked product',5,true,false);
 insert into public.orders(id,store_id,grand_total,payment_status,status)
 values(v_order,v_store,50,'unpaid','pending');
 insert into public.order_items(id,order_id,product_id,quantity,product_name,unit_price,line_total)
 values(v_item,v_order,v_product,2,'Tracked product',25,50);
 if not exists(
   select 1 from public.order_stock_reservations
   where order_id=v_order and order_item_id=v_item and product_id=v_product
     and store_id=v_store and quantity=2 and status='reserved'
 ) then
   raise exception 'Tracked checkout line did not create a stock reservation';
 end if;
 if has_table_privilege('anon','public.order_stock_reservations','SELECT')
    or has_table_privilege('authenticated','public.order_stock_reservations','SELECT')
    or not has_table_privilege('service_role','public.order_stock_reservations','SELECT') then
   raise exception 'Stock reservations must be private to service_role and privileged functions';
 end if;
end $$;

-- Successful PayFast confirmation commits stock reservations without restoring inventory.
do $$
declare
 v_store uuid := '10000000-0000-4000-8000-000000000001';
 v_product uuid := '40000000-0000-4000-8000-000000000001';
 v_order uuid := '30000000-0000-4000-8000-000000000011';
 v_tx uuid := '50000000-0000-4000-8000-000000000011';
 v_stock integer;
begin
 update public.products set inventory_quantity=8 where id=v_product;
 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,status,payment_method)
 values(v_order,v_store,50,50,'unpaid','pending','payfast');
 insert into public.payment_transactions(id,store_id,order_id,provider,amount,status,provider_payload)
 values(v_tx,v_store,v_order,'payfast',50,'pending','{}');
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status)
 values(v_order,gen_random_uuid(),v_product,v_store,2,'reserved');

 if not public.confirm_payfast_payment(v_tx,'PF-TEST-SETTLED',50,'{"status":"COMPLETE"}'::jsonb) then
   raise exception 'Successful PayFast confirmation was rejected';
 end if;
 if not public.confirm_payfast_payment(v_tx,'PF-TEST-SETTLED',50,'{"status":"COMPLETE"}'::jsonb) then
   raise exception 'Repeated successful PayFast confirmation should be idempotent';
 end if;
 if not exists(select 1 from public.orders where id=v_order and payment_status='paid' and status='paid') then
   raise exception 'Successful PayFast order was not marked paid';
 end if;
 if not exists(select 1 from public.payment_transactions where id=v_tx and status='succeeded') then
   raise exception 'Successful PayFast transaction was not settled';
 end if;
 if not exists(select 1 from public.order_stock_reservations where order_id=v_order and status='committed') then
   raise exception 'Successful PayFast stock reservation was not committed';
 end if;
 select inventory_quantity into v_stock from public.products where id=v_product;
 if v_stock<>8 then raise exception 'PayFast success must not restore reserved stock; got %',v_stock; end if;
end $$;


-- Expired unpaid reservations are released once, including across bounded worker batches.
do $$
declare
 v_store uuid := '10000000-0000-4000-8000-000000000001';
 v_product uuid := '40000000-0000-4000-8000-000000000001';
 v_order uuid := '30000000-0000-4000-8000-000000000012';
 v_tx uuid := '50000000-0000-4000-8000-000000000012';
 v_stock integer;
 v_released integer;
begin
 update public.products set inventory_quantity=5 where id=v_product;
 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,status,payment_method)
 values(v_order,v_store,125,125,'unpaid','pending','eft');
 insert into public.payment_transactions(id,store_id,order_id,provider,amount,status,provider_payload)
 values(v_tx,v_store,v_order,'manual',125,'pending','{"method":"eft"}');
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status,expires_at)
 values
  (v_order,gen_random_uuid(),v_product,v_store,2,'reserved',now()-interval '2 hours'),
  (v_order,gen_random_uuid(),v_product,v_store,3,'reserved',now()-interval '2 hours');

 select public.release_expired_order_stock_reservations(1) into v_released;
 if v_released<>2 then raise exception 'One order expiry batch must release all two reservations atomically, got %',v_released; end if;
 select inventory_quantity into v_stock from public.products where id=v_product;
 if v_stock<>10 then raise exception 'Atomic order expiry restored incorrect stock: %',v_stock; end if;
 if not exists(select 1 from public.orders where id=v_order and payment_status='failed') then
   raise exception 'Expired order was not marked failed after all reservations released';
 end if;
 if not exists(select 1 from public.payment_transactions where id=v_tx and status='failed') then
   raise exception 'Expired payment transaction was not marked failed';
 end if;

 select public.release_expired_order_stock_reservations(1) into v_released;
 if v_released<>0 then raise exception 'Repeated expiry worker must not release an order twice, got %',v_released; end if;

 select public.release_expired_order_stock_reservations(100) into v_released;
 if v_released<>0 then raise exception 'Repeated expiry worker must not release stock twice'; end if;
 select inventory_quantity into v_stock from public.products where id=v_product;
 if v_stock<>10 then raise exception 'Repeated expiry worker changed stock unexpectedly: %',v_stock; end if;
 if has_function_privilege('anon','public.release_expired_order_stock_reservations(integer)','EXECUTE')
    or has_function_privilege('authenticated','public.release_expired_order_stock_reservations(integer)','EXECUTE')
    or not has_function_privilege('service_role','public.release_expired_order_stock_reservations(integer)','EXECUTE') then
   raise exception 'Expired stock release must be restricted to service_role';
 end if;
end $$;


-- Never partially release an order when even one item reservation is still live.
do $$
declare
 v_store uuid := '10000000-0000-4000-8000-000000000001';
 v_product uuid := '40000000-0000-4000-8000-000000000001';
 v_order uuid := '30000000-0000-4000-8000-000000000013';
 v_tx uuid := '50000000-0000-4000-8000-000000000013';
 v_stock integer;
 v_released integer;
begin
 update public.products set inventory_quantity=5 where id=v_product;
 insert into public.orders(id,store_id,grand_total,subtotal,payment_status,status,payment_method)
 values(v_order,v_store,125,125,'unpaid','pending','eft');
 insert into public.payment_transactions(id,store_id,order_id,provider,amount,status,provider_payload)
 values(v_tx,v_store,v_order,'manual',125,'pending','{"method":"eft"}');
 insert into public.order_stock_reservations(order_id,order_item_id,product_id,store_id,quantity,status,expires_at)
 values
  (v_order,gen_random_uuid(),v_product,v_store,2,'reserved',now()-interval '2 minutes'),
  (v_order,gen_random_uuid(),v_product,v_store,3,'reserved',now()+interval '20 minutes');

 select public.release_expired_order_stock_reservations(100) into v_released;
 if v_released<>0 then raise exception 'An order with a live reservation must not be partially expired'; end if;
 select inventory_quantity into v_stock from public.products where id=v_product;
 if v_stock<>5 then raise exception 'Partial order expiry restored inventory unexpectedly: %',v_stock; end if;
 if not exists(select 1 from public.orders where id=v_order and payment_status='unpaid') then
   raise exception 'An order with a live reservation must remain unpaid';
 end if;
 if not exists(select 1 from public.payment_transactions where id=v_tx and status='pending') then
   raise exception 'An order with a live reservation must keep its payment pending';
 end if;
 if (select count(*) from public.order_stock_reservations where order_id=v_order and status='reserved')<>2 then
   raise exception 'An order with a live reservation must retain all reservations';
 end if;
end $$;


-- Public EFT display must use invoker permissions and narrow, RLS-filtered access.
do $$
begin
  if not exists (
    select 1 from pg_class c
    where c.oid='public.storefront_eft_settings'::regclass
      and coalesce(c.reloptions,'{}'::text[]) @> array['security_invoker=true']
  ) then
    raise exception 'Public EFT view must use security_invoker=true';
  end if;

  if not (
    select relrowsecurity from pg_class
    where oid='public.store_eft_settings'::regclass
  ) then
    raise exception 'EFT settings must retain row-level security';
  end if;

  if has_table_privilege('anon','public.store_eft_settings','SELECT') then
    raise exception 'Anonymous users must not receive unrestricted EFT table SELECT';
  end if;
  if not has_column_privilege('anon','public.store_eft_settings','bank_name','SELECT')
     or not has_column_privilege('anon','public.store_eft_settings','enabled','SELECT')
     or has_column_privilege('anon','public.store_eft_settings','updated_at','SELECT') then
    raise exception 'Anonymous EFT column grants are not restricted to storefront display fields';
  end if;

  if has_table_privilege('anon','public.stores','SELECT')
     or not has_column_privilege('anon','public.stores','id','SELECT')
     or not has_column_privilege('anon','public.stores','status','SELECT') then
    raise exception 'Anonymous store grants must be limited to the published-store join columns';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname='public'
      and tablename='store_eft_settings'
      and policyname='Public can read enabled EFT settings for published stores'
      and qual ilike '%enabled%'
      and qual ilike '%published%'
  ) then
    raise exception 'Public EFT policy must filter enabled settings on published stores';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid='public.order_stock_reservations'::regclass
      and conname='order_stock_reservations_order_item_id_key'
      and contype='u'
  ) then
    raise exception 'Stock reservation order_item_id uniqueness constraint must remain';
  end if;
  if to_regclass('public.order_stock_reservations_order_item_uidx') is not null then
    raise exception 'Redundant stock reservation unique index was not removed';
  end if;
end $$;


-- Legacy checkout and trigger functions must not be directly executable by public roles.
do $$
begin
  if to_regprocedure('public.place_storefront_order(text,jsonb,jsonb,text,jsonb)') is not null
     and (
       has_function_privilege('anon','public.place_storefront_order(text,jsonb,jsonb,text,jsonb)','EXECUTE')
       or has_function_privilege('authenticated','public.place_storefront_order(text,jsonb,jsonb,text,jsonb)','EXECUTE')
     ) then
    raise exception 'Legacy place_storefront_order RPC must be retired';
  end if;

  if to_regprocedure('public.set_updated_at()') is not null and (
       has_function_privilege('anon','public.set_updated_at()','EXECUTE')
       or has_function_privilege('authenticated','public.set_updated_at()','EXECUTE')
     ) then
    raise exception 'set_updated_at trigger function must not be directly executable by application roles';
  end if;

  if to_regprocedure('public.touch_elevate_conversion_updated_at()') is not null and (
       has_function_privilege('anon','public.touch_elevate_conversion_updated_at()','EXECUTE')
       or has_function_privilege('authenticated','public.touch_elevate_conversion_updated_at()','EXECUTE')
     ) then
    raise exception 'Elevate trigger function must not be directly executable by application roles';
  end if;

  if to_regprocedure('public.place_storefront_order_v2(text,jsonb,jsonb,text,jsonb,text,text)') is not null
     and not has_function_privilege('anon','public.place_storefront_order_v2(text,jsonb,jsonb,text,jsonb,text,text)','EXECUTE') then
    raise exception 'Current storefront checkout RPC must remain available';
  end if;
end $$;
