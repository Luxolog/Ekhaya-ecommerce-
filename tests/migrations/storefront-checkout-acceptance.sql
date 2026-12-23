\set ON_ERROR_STOP on
insert into public.stores(id,slug,status,currency,settings) values
 ('10000000-0000-0000-0000-000000000001','flat','published','ZAR','{"shipping":{"enabled":true,"method":"flat_rate","fee":"75","free_threshold":"500"}}'),
 ('10000000-0000-0000-0000-000000000002','quote','published','ZAR','{"shipping":{"enabled":true,"method":"quote","fee":"0"}}'),
 ('10000000-0000-0000-0000-000000000003','pickup','published','ZAR','{"shipping":{"enabled":false,"method":"none"}}');
insert into public.products(id,store_id,status,name,slug,sku,product_type,category,price,track_inventory,inventory_quantity,allow_backorder) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','published','Small item','small','S1','physical','Test',100,false,0,false),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','published','Large item','large','L1','physical','Test',500,false,0,false),
 ('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','published','Quote item','quote','Q1','physical','Test',200,false,0,false),
 ('20000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000003','published','Pickup item','pickup','P1','physical','Test',250,false,0,false);
do $$
declare o record;
begin
 select * into o from public.place_storefront_order('flat','{"first_name":"A","last_name":"B","email":"flat@example.com"}','[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,null,'{"address_line1":"10 Main Street","city":"Pretoria","postal_code":"0001","country":"South Africa"}'::jsonb);
 if o.grand_total<>175 or o.shipping_total<>75 then raise exception 'Flat-rate shipping total incorrect: %',row_to_json(o); end if;
 select * into o from public.place_storefront_order('flat','{"first_name":"A","last_name":"B","email":"free@example.com"}','[{"product_id":"20000000-0000-0000-0000/000000000002","quantity":1}]'::jsonb,null,'{"address_line1":"10 Main Street","city":"Pretoria","postal_code":"0001","country":"South Africa"}'::jsonb);
 if o.grand_total<>500 or o.shipping_total<>0 then raise exception 'Free-threshold shipping incorrect: %',row_to_json(o); end if;
 select * into o from public.place_storefront_order('quote','{"first_name":"A","last_name":"B","email":"quote@example.com"}','[{"product_id":"20000000-0000-0000-0000-000000000003","quantity":1}]'::jsonb,null,'{"address_line1":"10 Main Street","city":"Pretoria","postal_code":"0001","country":"South Africa"}'::jsonb);
 if o.grand_total<>200 or o.shipping_total<>0 then raise exception 'Quote order must not collect unknown shipping: %',row_to_json(o); end if;
 select * into o from public.place_storefront_order('pickup','{"first_name":"A","last_name":"B","email":"pickup@example.com"}','[{"product_id":"20000000-0000-0000-0000-000000000004","quantity":1}]'::jsonb,null,null);
 if o.grand_total<>250 or o.shipping_total<>0 then raise exception 'No-delivery checkout incorrect: %',row_to_json(o); end if;
 begin
  perform public.place_storefront_order('flat','{"first_name":"A","last_name":"B","email":"bad-address@example.com"}','[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,null,'{"address_line1":"x","city":"P","postal_code":"1","country":"ZA"}'::jsonb);
  raise exception 'Invalid delivery address unexpectedly accepted';
 exception when others then
  if sqlerrm='Invalid delivery address unexpectedly accepted' then raise; end if;
 end;
end $$;
