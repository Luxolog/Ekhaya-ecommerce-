\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email,raw_user_meta_data) values
 ('10000000-0000-0000-0000-000000000001','merchant-a@example.test','{}'),
 ('10000000-0000-0000-0000-000000000002','merchant-b@example.test','{}')
on conflict (id) do nothing;
insert into public.stores(id,owner_user_id,name,slug,status,currency,settings) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Checkout A','checkout-a','published','ZAR','{"shipping":{"enabled":true,"method":"flat_rate","fee":"75.00","free_threshold":"300.00"}}'),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000002','Checkout B','checkout-b','published','ZAR','{"shipping":{"enabled":true,"method":"flat_rate","fee":"20.00"}}');
insert into public.products(id,store_id,name,slug,status,price,track_inventory,inventory_quantity,allow_backorder) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','Test item','test-item','published',100,true,5,false),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','Other merchant item','other-item','published',50,false,0,false),
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001','Hidden item','hidden-item','draft',25,false,0,false);
do $$
declare r record; v_order public.orders%rowtype; v_item_count int; v_stock int;
begin
 select * into r from public.place_storefront_order('checkout-a',
  '{"email":"buyer@example.test","first_name":"Test","last_name":"Buyer"}',
  '[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":2}]',
  'CI checkout', '{"address_line1":"12 Test Road","city":"Pretoria","postal_code":"0001","country":"South Africa"}');
 if r.grand_total<>275 or r.shipping_total<>75 then raise exception 'Flat shipping total mismatch: %',row_to_json(r); end if;
 select * into v_order from public.orders where id=r.order_id;
 if v_order.subtotal<>200 or v_order.shipping_total<>75 or v_order.grand_total<>275 or v_order.customer_email<>'buyer@example.test' then raise exception 'Persisted order totals/details mismatch'; end if;
 select count(*) into v_item_count from public.order_items where order_id=r.order_id;
 if v_item_count<>1 then raise exception 'Order item missing'; end if;
 select inventory_quantity into v_stock from public.products where id='30000000-0000-0000-0000-000000000001';
 if v_stock<>5 then raise exception 'Unpaid order must not decrement inventory; found %',v_stock; end if;
 update public.stores set settings='{"shipping":{"enabled":true,"method":"flat_rate","fee":"75.00","free_threshold":"100.00"}}' where slug='checkout-a';
 select * into r from public.place_storefront_order('checkout-a','{"email":"threshold@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]',null,null);
 if r.grand_total<>100 or r.shipping_total<>0 then raise exception 'Free-shipping threshold mismatch'; end if;
 update public.stores set settings='{"shipping":{"enabled":false,"method":"flat_rate","fee":"75.00"}}' where slug='checkout-a';
 select * into r from public.place_storefront_order('checkout-a','{"email":"disabled@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]',null,null);
 if r.grand_total<>100 or r.shipping_total<>0 then raise exception 'Disabled shipping should be zero'; end if;
 begin
  perform * from public.place_storefront_order('checkout-a','{"email":"bad"}','[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]',null,null);
  raise exception 'CI_EXPECT_INVALID_EMAIL_ACCEPTED';
 exception when others then if sqlerrm='CI_EXPECT_INVALID_EMAIL_ACCEPTED' then raise; end if; end;
 begin
  perform * from public.place_storefront_order('checkout-a','{"email":"cross@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000002","quantity":1}]',null,null);
  raise exception 'CI_EXPECT_CROSS_STORE_ACCEPTED';
 exception when others then if sqlerrm='CI_EXPECT_CROSS_STORE_ACCEPTED' then raise; end if; end;
 begin
  perform * from public.place_storefront_order('checkout-a','{"email":"hidden@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000003","quantity":1}]',null,null);
  raise exception 'CI_EXPECT_DRAFT_ACCEPTED';
 exception when others then if sqlerrm='CI_EXPECT_DRAFT_ACCEPTED' then raise; end if; end;
 begin
  perform * from public.place_storefront_order('checkout-a','{"email":"duplicate@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1},{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]',null,null);
  raise exception 'CI_EXPECT_DUPLICATE_ACCEPTED';
 exception when others then if sqlerrm='CI_EXPECT_DUPLICATE_ACCEPTED' then raise; end if; end;
 begin
  perform * from public.place_storefront_order('checkout-a','{"email":"stock@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":99}]',null,null);
  raise exception 'CI_EXPECT_OVERSOLD_ACCEPTED';
 exception when others then if sqlerrm='CI_EXPECT_OVERSOLD_ACCEPTED' then raise; end if; end;
 begin
  perform * from public.place_storefront_order('checkout-a','{"email":"address@example.test"}','[{"product_id":"30000000-0000-0000-0000-000000000001","quantity":1}]',null,'{"address_line1":"x","city":"P","postal_code":"1","country":"ZA"}');
  raise exception 'CI_EXPECT_BAD_ADDRESS_ACCEPTED';
 exception when others then if sqlerrm='CI_EXPECT_BAD_ADDRESS_ACCEPTED' then raise; end if; end;
 raise notice 'Checkout acceptance passed: trusted totals, flat/free/disabled shipping, persisted order without unpaid stock decrement, invalid email/address, cross-tenant/draft products, duplicate cart and oversell prevention.';
end $$;
rollback;
