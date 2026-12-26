-- Storefront checkout may read enabled payment methods and EFT instructions only from published store settings.
-- Keep EFT display limited to explicitly enabled fields and validate the order belongs to the requested merchant.
create or replace function public.get_storefront_order_eft_details(p_order_id uuid,p_store_slug text,p_customer_email text)
returns table(order_number bigint,grand_total numeric,currency text,customer_email text,bank_name text,account_name text,account_number text,branch_code text,account_type text,payment_reference text,instructions text)
language plpgsql security definer set search_path=public,private as $$
declare v_order public.orders%rowtype;v_store public.stores%rowtype;v_eft jsonb;
begin
 select * into v_order from public.orders where id=p_order_id and lower(customer_email)=lower(trim(p_customer_email)) and status='pending' and payment_status in ('unpaid','failed');
 if not found then raise exception 'Order not found or no longer awaiting EFT payment.';end if;
 select * into v_store from public.stores where id=v_order.store_id and slug=p_store_slug and status='published';
 if not found then raise exception 'Storefront not available.';end if;
 v_eft:=coalesce(v_store.settings->'payment_methods'->'eft','{}'::jsonb);
 if coalesce(v_eft->>'enabled','false')<>'true' then raise exception 'EFT is not enabled for this store.';end if;
 return query select v_order.order_number,v_order.grand_total,v_order.currency,v_order.customer_email,
 v_eft->>'bank_name',v_eft->>'account_name',v_eft->>'account_number',v_eft->>'branch_code',v_eft->>'account_type',
 coalesce(v_eft->>'payment_reference','Order number'),coalesce(v_eft->>'instructions','');
end $$;
revoke all on function public.get_storefront_order_eft_details(uuid,text,text) from public,authenticated;
grant execute on function public.get_storefront_order_eft_details(uuid,text,text) to anon;
