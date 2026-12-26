-- Merchant-authorized EFT reconciliation with auditable confirmation and atomic stock decrement.
create table if not exists public.eft_payment_confirmations (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id) on delete cascade,
 order_id uuid not null references public.orders(id) on delete cascade,
 confirmed_by uuid not null references auth.users(id),
 payment_reference text not null,
 note text,
 confirmed_at timestamptz not null default now(),
 unique(order_id)
);
alter table public.eft_payment_confirmations enable row level security;
revoke all on public.eft_payment_confirmations from public,anon,authenticated;

create or replace function public.confirm_store_eft_payment(
 p_order_id uuid,
 p_payment_reference text,
 p_note text default null
) returns boolean
language plpgsql security definer
set search_path=public,private as $$
declare v_order public.orders%rowtype; v_item record; v_user uuid;
begin
 v_user:=auth.uid();
 if v_user is null then raise exception 'Sign in to confirm EFT payment.'; end if;
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found.'; end if;
 if not private.is_store_manager(v_order.store_id) then raise exception 'You cannot manage this store.'; end if;
 if v_order.status not in ('pending','payment_pending') or v_order.payment_status not in ('unpaid','failed') then
  if v_order.payment_status='paid' then return true; end if;
  raise exception 'This order is not awaiting EFT payment.';
 end if;
 if length(trim(coalesce(p_payment_reference,'')))<3 or length(p_payment_reference)>120 then raise exception 'Enter a bank reference or POP reference.'; end if;
 for v_item in
  select p.id,p.track_inventory,p.allow_backorder,p.inventory_quantity,oi.quantity
  from public.order_items oi join public.products p on p.id=oi.product_id
  where oi.order_id=v_order.id and p.store_id=v_order.store_id
  order by p.id for update of p
 loop
  if v_item.track_inventory and not v_item.allow_backorder and v_item.inventory_quantity<v_item.quantity then
   raise exception 'Insufficient stock to confirm this order. Resolve stock before marking EFT paid.';
  end if;
 end loop;
 update public.products p set inventory_quantity=p.inventory_quantity-oi.quantity
 from public.order_items oi where oi.order_id=v_order.id and oi.product_id=p.id
 and p.store_id=v_order.store_id and p.track_inventory and not p.allow_backorder;
 update public.orders set payment_status='paid',status='processing',updated_at=now() where id=v_order.id;
 insert into public.eft_payment_confirmations(store_id,order_id,confirmed_by,payment_reference,note)
 values(v_order.store_id,v_order.id,v_user,trim(p_payment_reference),left(trim(coalesce(p_note,'')),500))
 on conflict(order_id) do nothing;
 return true;
end; $$;
revoke all on function public.confirm_store_eft_payment(uuid,text,text) from public,anon;
grant execute on function public.confirm_store_eft_payment(uuid,text,text) to authenticated;
