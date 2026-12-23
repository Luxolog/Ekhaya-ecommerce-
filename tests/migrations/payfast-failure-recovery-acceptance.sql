\set ON_ERROR_STOP on
insert into public.stores(id,slug,status,currency,settings) values
 ('30000000-0000-0000-0000-000000000001','stock-recovery','published','ZAR','{"shipping":{"enabled":false,"method":"none"}}');
insert into public.products(id,store_id,status,name,slug,sku,product_type,category,price,track_inventory,inventory_quantity,allow_backorder) values
 ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','published','Tracked item','tracked','TR1','physical','Test',100,true,5,false);
insert into public.orders(id,store_id,status,payment_status,currency,subtotal,discount_total,shipping_total,tax_total,grand_total,customer_email)
 values('50000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','pending','unpaid','ZAR',200,0,0,0,200,'stock@example.com');
insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total,product_snapshot)
 values('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','Tracked item','TR1',2,100,200,'{}');
insert into public.payment_transactions(id,store_id,order_id,provider,amount,currency,status,provider_payload)
 values('60000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','payfast',200,'ZAR','pending','{}');

do $$
declare v_stock integer; v_order_status text; v_payment_status text; v_result boolean;
begin
 select inventory_quantity into v_stock from public.products where id='40000000-0000-0000-0000-000000000001';
 if v_stock<>5 then raise exception 'Initial inventory fixture incorrect: %',v_stock; end if;
 select public.fail_payfast_payment('60000000-0000-0000-0000-000000000001','{"payment_status":"FAILED"}'::jsonb) into v_result;
 if v_result is distinct from true then raise exception 'First payment failure was not recorded'; end if;
 select inventory_quantity into v_stock from public.products where id='40000000-0000-0000-0000-000000000001';
 select status,payment_status into v_order_status,v_payment_status from public.orders where id='50000000-0000-0000-0000-000000000001';
 if v_stock<>7 or v_order_status<>'cancelled' or v_payment_status<>'failed' then raise exception 'Failure did not restore stock and cancel order: stock %, order %, payment %',v_stock,v_order_status,v_payment_status; end if;
 select public.fail_payfast_payment('60000000-0000-0000-0000-000000000001','{"payment_status":"FAILED"}'::jsonb) into v_result;
 select inventory_quantity into v_stock from public.products where id='40000000-0000-0000-0000-000000000001';
 if v_result is distinct from true or v_stock<>7 then raise exception 'Repeated failure released stock twice: stock %',v_stock; end if;
end $$;

-- Successful confirmation updates transaction and order together; replay is idempotent.
insert into public.orders(id,store_id,status,payment_status,currency,subtotal,discount_total,shipping_total,tax_total,grand_total,customer_email)
 values('50000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001','pending','unpaid','ZAR',75,0,0,0,75,'success@example.com');
insert into public.payment_transactions(id,store_id,order_id,provider,amount,currency,status,provider_payload)
 values('60000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000002','payfast',75,'ZAR','pending','{}');

do $$
declare v_result boolean; v_tx_status text; v_order_status text; v_payment_status text;
begin
 select public.confirm_payfast_payment('60000000-0000-0000-0000-000000000002','pf-success-1',75,'{"payment_status":"COMPLETE"}'::jsonb) into v_result;
 if v_result is distinct from true then raise exception 'Valid payment confirmation failed'; end if;
 select status into v_tx_status from public.payment_transactions where id='60000000-0000-0000-0000-000000000002';
 select status,payment_status into v_order_status,v_payment_status from public.orders where id='50000000-0000-0000-0000-000000000002';
 if v_tx_status<>'succeeded' or v_order_status<>'paid' or v_payment_status<>'paid' then raise exception 'Success did not mark transaction/order paid'; end if;
 select public.confirm_payfast_payment('60000000-0000-0000-0000-000000000002','pf-success-1',75,'{"payment_status":"COMPLETE"}'::jsonb) into v_result;
 if v_result is distinct from true then raise exception 'Duplicate success callback is not idempotent'; end if;
 select public.fail_payfast_payment('60000000-0000-0000-0000-000000000002','{"payment_status":"FAILED"}'::jsonb) into v_result;
 if v_result is distinct from false then raise exception 'Failure callback incorrectly changed a succeeded payment'; end if;
 select status,payment_status into v_order_status,v_payment_status from public.orders where id='50000000-0000-0000-0000-000000000002';
 if v_order_status<>'paid' or v_payment_status<>'paid' then raise exception 'Late failure downgraded a paid order'; end if;
end $$;

-- A delayed COMPLETE notification after failure must be rejected without mutation.
insert into public.orders(id,store_id,status,payment_status,currency,subtotal,discount_total,shipping_total,tax_total,grand_total,customer_email)
 values('50000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000001','cancelled','failed','ZAR',50,0,0,0,50,'late@example.com');
insert into public.payment_transactions(id,store_id,order_id,provider,amount,currency,status,provider_payload)
 values('60000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000003','payfast',50,'ZAR','failed','{}');

do $$
declare v_result boolean; v_tx_status text; v_order_status text; v_payment_status text;
begin
 select public.confirm_payfast_payment('60000000-0000-0000-0000-000000000003','pf-late-1',50,'{"payment_status":"COMPLETE"}'::jsonb) into v_result;
 if v_result is distinct from false then raise exception 'Late success after failure was accepted'; end if;
 select status into v_tx_status from public.payment_transactions where id='60000000-0000-0000-0000-000000000003';
 select status,payment_status into v_order_status,v_payment_status from public.orders where id='50000000-0000-0000-0000-000000000003';
 if v_tx_status<>'failed' or v_order_status<>'cancelled' or v_payment_status<>'failed' then raise exception 'Late success mutated failed payment/order state'; end if;
end $$;
