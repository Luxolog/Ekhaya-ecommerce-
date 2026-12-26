-- Reconcile inventory at confirmed payment, not at guest order creation.
-- Stock checks and decrements happen inside the payment-confirmation transaction.
create or replace function public.confirm_payfast_payment(
 p_transaction_id uuid,
 p_provider_transaction_id text,
 p_amount numeric,
 p_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path=public,private
as $$
declare
 v_tx public.payment_transactions%rowtype;
 v_order public.orders%rowtype;
 v_item record;
begin
 select * into v_tx from public.payment_transactions where id=p_transaction_id and provider='payfast' for update;
 if not found then return false; end if;
 select * into v_order from public.orders where id=v_tx.order_id and store_id=v_tx.store_id for update;
 if not found then return false; end if;
 if v_tx.status='succeeded' then return v_order.payment_status='paid'; end if;
 if v_tx.status<>'pending' or v_order.status<>'pending' or v_order.payment_status not in ('unpaid','failed') then return false; end if;
 if round(v_tx.amount,2)<>round(p_amount,2) or round(v_order.grand_total,2)<>round(p_amount,2) then return false; end if;

 -- Lock each ordered product and verify stock before changing any inventory.
 for v_item in
  select p.id,p.track_inventory,p.allow_backorder,p.inventory_quantity,oi.quantity
  from public.order_items oi join public.products p on p.id=oi.product_id
  where oi.order_id=v_order.id and p.store_id=v_order.store_id
  order by p.id for update of p
 loop
  if v_item.track_inventory and not v_item.allow_backorder and v_item.inventory_quantity<v_item.quantity then
   return false;
  end if;
 end loop;

 update public.payment_transactions
 set status='succeeded',provider_transaction_id=p_provider_transaction_id,
     provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_payload,'{}'::jsonb),updated_at=now()
 where id=p_transaction_id;
 update public.orders set payment_status='paid',status='paid',updated_at=now() where id=v_order.id;

 update public.products p set inventory_quantity=p.inventory_quantity-oi.quantity
 from public.order_items oi
 where oi.order_id=v_order.id and oi.product_id=p.id and p.store_id=v_order.store_id
   and p.track_inventory and not p.allow_backorder;
 return true;
end; $$;
revoke all on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) from public,anon,authenticated;
grant execute on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) to service_role;
