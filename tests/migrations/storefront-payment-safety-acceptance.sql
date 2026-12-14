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
 insert into public.stores(id,owner_user_id,name,slug) values(v_store,v_owner,'Test Store','test-store');
 insert into public.store_eft_settings(store_id,enabled) values(v_store,true);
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
