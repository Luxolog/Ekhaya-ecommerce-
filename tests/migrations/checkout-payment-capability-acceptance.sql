\set ON_ERROR_STOP on
DO $$
DECLARE
 result record;
 stored_hash text;
begin
 select * into result from public.place_storefront_order(
  'shipping-test',
  '{"first_name":"Token","last_name":"Acceptance","email":"token-check@example.com"}',
  '[{"product_id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","quantity":1}]',
  null,'{"fulfilment_method":"collection"}'
 );
 if result.checkout_token is null or length(result.checkout_token)<>64 then
  raise exception 'Checkout capability token was not returned as a 256-bit hex token';
 end if;
 select checkout_token_hash into stored_hash from public.orders where id=result.order_id;
 if stored_hash is null or stored_hash= result.checkout_token or stored_hash<>encode(digest(result.checkout_token,'sha256'),'hex') then
  raise exception 'Order did not store only the expected SHA-256 token hash';
 end if;
 if stored_hash=encode(digest('not-the-issued-token','sha256'),'hex') then
  raise exception 'Unexpected token hash collision';
 end if;
end $$;
