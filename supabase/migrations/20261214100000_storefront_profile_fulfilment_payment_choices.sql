-- Merchant storefront profile, fulfilment choices and payment selection.
-- Additive only: existing stores, products, orders and credentials are preserved.
alter table public.stores
  add column if not exists public_contact_email text,
  add column if not exists public_contact_phone text,
  add column if not exists public_whatsapp text,
  add column if not exists public_business_address text,
  add column if not exists collection_address text,
  add column if not exists collection_instructions text,
  add column if not exists site_type text,
  add column if not exists website_content jsonb not null default '{}'::jsonb,
  add column if not exists industry text;

alter table public.orders
  add column if not exists fulfilment_method text not null default 'delivery'
    check (fulfilment_method in ('delivery','collection')),
  add column if not exists payment_method text
    check (payment_method is null or payment_method in ('payfast','eft','paystack')),
  add column if not exists fulfilment_details jsonb not null default '{}'::jsonb;

-- Expose only customer-facing merchant profile fields in the public storefront view.
-- Keep the existing owner-executed view model: the SEO projection reads private stores.settings,
-- which must not be granted to anon. The view exposes only the explicit published-store fields below.
create or replace view public.storefront_stores as
select id, name, slug, description, logo_url, favicon_url, currency,
       country_code, storefront_theme_id, storefront_appearance,
       jsonb_build_object(
         'title', case when jsonb_typeof(settings #> '{seo,title}') = 'string' then settings #>> '{seo,title}' else '' end,
         'description', case when jsonb_typeof(settings #> '{seo,description}') = 'string' then settings #>> '{seo,description}' else '' end,
         'noindex', case when settings #>> '{seo,noindex}' in ('true','false') then (settings #>> '{seo,noindex}')::boolean else false end,
         'social_image_url', case when jsonb_typeof(settings #> '{seo,socialImageUrl}') = 'string' then settings #>> '{seo,socialImageUrl}' else '' end
       ) as seo,
       site_type, website_content, industry,
       public_contact_email as contact_email,
       public_contact_phone as contact_phone,
       public_whatsapp, public_business_address, collection_address,
       collection_instructions
from public.stores where status = 'published';

grant select (id, name, slug, description, logo_url, favicon_url, currency,
  country_code, status, storefront_theme_id, storefront_appearance,
  public_contact_email, public_contact_phone, public_whatsapp,
  public_business_address, collection_address, collection_instructions)
on public.stores to anon;

-- Server-side checkout calculates the shipping charge from merchant settings.
create or replace function public.place_storefront_order_v2(
 p_store_slug text,
 p_customer jsonb,
 p_items jsonb,
 p_customer_note text default null,
 p_shipping_address jsonb default null,
 p_fulfilment_method text default 'delivery',
 p_payment_method text default null
)
returns table(order_id uuid,order_number bigint,grand_total numeric,shipping_total numeric)
language plpgsql
security definer
set search_path=public,private
as $$
declare
 v_store public.stores%rowtype; v_customer_id uuid; v_order_id uuid; v_order_number bigint;
 v_subtotal numeric(12,2):=0; v_item jsonb; v_product public.products%rowtype;
 v_quantity integer; v_line_total numeric(12,2); v_email text;
 v_shipping jsonb; v_eft jsonb; v_fee numeric(12,2):=0; v_total numeric(12,2);
 v_payment_ready boolean:=false; v_fulfilment jsonb:='{}'::jsonb;
begin
 if jsonb_typeof(p_customer)<>'object' or jsonb_typeof(p_items)<>'array'
   or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then
   raise exception 'Invalid checkout details.';
 end if;
 if p_fulfilment_method not in ('delivery','collection') then raise exception 'Choose delivery or collection.'; end if;
 if p_payment_method is not null and p_payment_method not in ('payfast','eft','paystack') then raise exception 'Choose an available payment method.'; end if;
 if (select count(distinct value->>'product_id') from jsonb_array_elements(p_items))<>jsonb_array_length(p_items) then
   raise exception 'Duplicate products in cart. Please refresh your shopping bag.';
 end if;
 v_email:=lower(trim(coalesce(p_customer->>'email','')));
 if v_email='' or length(v_email)>254 or v_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' then
   raise exception 'Enter a valid email address.';
 end if;
 select * into v_store from public.stores where slug=p_store_slug and status='published' limit 1;
 if not found then raise exception 'This storefront is not available.'; end if;
 v_shipping:=coalesce(v_store.settings->'shipping','{}'::jsonb);
 select coalesce(to_jsonb(e), '{}'::jsonb) into v_eft from public.store_eft_settings e where e.store_id=v_store.id and e.enabled=true;
 v_eft:=coalesce(v_eft,'{}'::jsonb);
 if p_fulfilment_method='delivery' then
   if coalesce((v_shipping->>'enabled')::boolean,false)=false then raise exception 'Delivery is not available. Choose collection.'; end if;
   if p_shipping_address is null or jsonb_typeof(p_shipping_address)<>'object'
     or length(trim(coalesce(p_shipping_address->>'address_line1','')))<3
     or length(trim(coalesce(p_shipping_address->>'city','')))<2
     or length(trim(coalesce(p_shipping_address->>'postal_code','')))<3
     or length(trim(coalesce(p_shipping_address->>'country','')))<2 then
     raise exception 'Complete the required delivery address fields.';
   end if;
 elsif length(trim(coalesce(v_store.collection_address,'')))<3 then
   raise exception 'The store has not configured collection details. Please contact the merchant.';
 end if;
 if p_fulfilment_method='delivery' and v_shipping->>'method'='quote' then
   -- Quote orders are requests only; payment is selected after the merchant confirms delivery cost.
   if p_payment_method is not null then raise exception 'Payment is collected after the merchant confirms the delivery fee.'; end if;
 elsif p_payment_method='eft' then
   if coalesce((v_eft->>'enabled')::boolean,false)=false
     or length(trim(coalesce(v_eft->>'account_name','')))<2
     or length(trim(coalesce(v_eft->>'bank_name','')))<2
     or length(trim(coalesce(v_eft->>'account_number','')))<4 then
     raise exception 'EFT is not configured for this store.';
   end if;
 else
   select exists(select 1 from public.store_payment_secrets ps
     where ps.store_id=v_store.id and ps.provider=p_payment_method
       and (ps.connection_status='verified'
         or (ps.provider='payfast' and ps.environment='sandbox'))) into v_payment_ready;
   if not v_payment_ready then raise exception 'The selected payment method is not active for this store.'; end if;
 end if;
 select id into v_customer_id from public.customers
 where store_id=v_store.id and lower(email)=v_email limit 1;
 if v_customer_id is null then
   insert into public.customers(store_id,email,first_name,last_name,phone)
   values(v_store.id,v_email,nullif(trim(p_customer->>'first_name'),''),nullif(trim(p_customer->>'last_name'),''),nullif(trim(p_customer->>'phone'),'')) returning id into v_customer_id;
 else
   update public.customers set first_name=coalesce(nullif(trim(p_customer->>'first_name'),''),first_name),
     last_name=coalesce(nullif(trim(p_customer->>'last_name'),''),last_name),
     phone=coalesce(nullif(trim(p_customer->>'phone'),''),phone),updated_at=now() where id=v_customer_id;
 end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
   if coalesce(v_item->>'product_id','') !~* '^[0-9a-f-]{36}$' then raise exception 'Invalid product in cart.'; end if;
   v_quantity:=(v_item->>'quantity')::integer;
   if v_quantity<1 or v_quantity>99 then raise exception 'Invalid product quantity.'; end if;
   select * into v_product from public.products where id=(v_item->>'product_id')::uuid and store_id=v_store.id and status='published' for update;
   if not found then raise exception 'A product in your cart is no longer available.'; end if;
   if v_product.track_inventory and not v_product.allow_backorder and v_product.inventory_quantity<v_quantity then raise exception 'Insufficient stock for %.',v_product.name; end if;
   v_subtotal:=v_subtotal+round(v_product.price*v_quantity,2);
 end loop;
 if p_fulfilment_method='delivery' then
   if coalesce(v_shipping->>'method','flat_rate')='quote' then
     -- The merchant confirms the fee later; the order remains unpaid with a zero provisional fee.
     v_fee:=0;
   elsif coalesce(v_shipping->>'method','flat_rate')='flat_rate' then
     v_fee:=coalesce((v_shipping->>'fee')::numeric,0);
     if v_fee<0 or v_fee>100000 then raise exception 'The store delivery fee is invalid.'; end if;
     if v_shipping->>'free_threshold' is not null then
       if (v_shipping->>'free_threshold')::numeric<0 or (v_shipping->>'free_threshold')::numeric>1000000 then raise exception 'The free-delivery threshold is invalid.'; end if;
       if v_subtotal>= (v_shipping->>'free_threshold')::numeric then v_fee:=0; end if;
     end if;
   elsif v_shipping->>'method'='free_shipping' then v_fee:=0;
   elsif v_shipping->>'method'='quote' then v_fee:=0;
   end if;
   v_fulfilment:=coalesce(p_shipping_address,'{}'::jsonb)||jsonb_build_object('delivery_name',coalesce(v_shipping->>'delivery_name','Delivery'),'delivery_notes',coalesce(v_shipping->>'notes',''),'fee_to_be_confirmed',v_shipping->>'method'='quote');
 else
   v_fulfilment:=jsonb_build_object('collection_address',v_store.collection_address,'collection_instructions',coalesce(v_store.collection_instructions,''));
 end if;
 v_total:=v_subtotal+v_fee;
 insert into public.orders(store_id,customer_id,status,payment_status,currency,subtotal,discount_total,shipping_total,tax_total,grand_total,customer_email,customer_note,shipping_address,fulfilment_method,payment_method,fulfilment_details)
 values(v_store.id,v_customer_id,'pending','unpaid',v_store.currency,v_subtotal,0,v_fee,0,v_total,v_email,nullif(trim(p_customer_note),''),case when p_fulfilment_method='delivery' then p_shipping_address else null end,p_fulfilment_method,p_payment_method,v_fulfilment)
 returning id,orders.order_number into v_order_id,v_order_number;
 for v_item in select value from jsonb_array_elements(p_items) loop
   v_quantity:=(v_item->>'quantity')::integer;
   select * into v_product from public.products where id=(v_item->>'product_id')::uuid and store_id=v_store.id and status='published' for update;
   v_line_total:=round(v_product.price*v_quantity,2);
   insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total,product_snapshot)
   values(v_order_id,v_product.id,v_product.name,v_product.sku,v_quantity,v_product.price,v_line_total,jsonb_build_object('slug',v_product.slug,'product_type',v_product.product_type,'category',v_product.category));
   if v_product.track_inventory and not v_product.allow_backorder then update public.products set inventory_quantity=inventory_quantity-v_quantity where id=v_product.id; end if;
 end loop;
 return query select v_order_id,v_order_number,v_total,v_fee;
end $$;
revoke all on function public.place_storefront_order_v2(text,jsonb,jsonb,text,jsonb,text,text) from public,authenticated;
grant execute on function public.place_storefront_order_v2(text,jsonb,jsonb,text,jsonb,text,text) to anon,authenticated;
