\set ON_ERROR_STOP on
insert into public.stores(id,slug,status,currency,settings) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','shipping-test','published','ZAR',
  '{"shipping":{"enabled":true,"method":"flat_rate","fee":75,"free_threshold":500}}');
insert into public.products(id,store_id,name,slug,sku,product_type,category,status,price,track_inventory,allow_backorder,inventory_quantity)
values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
 'Test item','test-item','SKU-1','physical','test','published',200,false,false,10);

DO $$
DECLARE
 c record;
 d record;
 f record;
 q record;
 saved public.orders%rowtype;
begin
 select * into c from public.place_storefront_order(
  'shipping-test','{"first_name":"Test","last_name":"Collection","email":"collection@example.com"}',
  '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
  null,'{"fulfilment_method":"collection"}'
 );
 if c.subtotal<>200 or c.shipping_total<>0 or c.grand_total<>200 then
  raise exception 'Collection totals incorrect: %, %, %',c.subtotal,c.shipping_total,c.grand_total;
 end if;
 select * into saved from public.orders where id=c.order_id;
 if saved.shipping_address->>'fulfilment_method'<>'collection' then raise exception 'Collection choice not saved'; end if;

 select * into d from public.place_storefront_order(
  'shipping-test','{"first_name":"Test","last_name":"Delivery","email":"delivery@example.com"}',
  '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
  null,'{"fulfilment_method":"delivery","address_line1":"123 Test Road","city":"Pretoria","postal_code":"0001","country":"South Africa"}'
 );
 if d.subtotal<>200 or d.shipping_total<>75 or d.grand_total<>275 then
  raise exception 'Flat rate delivery totals incorrect: %, %, %',d.subtotal,d.shipping_total,d.grand_total;
 end if;

 update public.stores set settings='{"shipping":{"enabled":true,"method":"flat_rate","fee":75,"free_threshold":150}}'
 where slug='shipping-test';
 select * into f from public.place_storefront_order(
  'shipping-test','{"first_name":"Test","last_name":"Free","email":"free@example.com"}',
  '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
  null,'{"fulfilment_method":"delivery","address_line1":"123 Test Road","city":"Pretoria","postal_code":"0001","country":"South Africa"}'
 );
 if f.shipping_total<>0 or f.grand_total<>200 then raise exception 'Free threshold totals incorrect'; end if;

 update public.stores set settings='{"shipping":{"enabled":true,"method":"quote","fee":0}}'
 where slug='shipping-test';
 select * into q from public.place_storefront_order(
  'shipping-test','{"first_name":"Test","last_name":"Quote","email":"quote@example.com"}',
  '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
  null,'{"fulfilment_method":"delivery","address_line1":"123 Test Road","city":"Pretoria","postal_code":"0001","country":"South Africa"}'
 );
 if q.shipping_total<>0 or q.grand_total<>200 then raise exception 'Quote delivery initial totals incorrect'; end if;
end $$;

-- Invalid fulfilment values and incomplete delivery addresses must be rejected.
DO $$
DECLARE
 rejected boolean := false;
begin
 begin
  perform * from public.place_storefront_order(
   'shipping-test','{"first_name":"Test","last_name":"Invalid","email":"invalid-fulfilment@example.com"}',
   '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
   null,'{"fulfilment_method":"drone"}'
  );
 exception when others then rejected := true;
 end;
 if not rejected then raise exception 'Unsupported fulfilment method was accepted'; end if;

 rejected := false;
 begin
  perform * from public.place_storefront_order(
   'shipping-test','{"first_name":"Test","last_name":"Missing Address","email":"missing-address@example.com"}',
   '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
   null,'{"fulfilment_method":"delivery","address_line1":"","city":"","postal_code":"","country":""}'
  );
 exception when others then rejected := true;
 end;
 if not rejected then raise exception 'Incomplete delivery address was accepted'; end if;
end $$;
