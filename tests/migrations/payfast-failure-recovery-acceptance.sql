\\set ON_ERROR_STOP on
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
