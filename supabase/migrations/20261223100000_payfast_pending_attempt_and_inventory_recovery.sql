-- Keep one active PayFast attempt per order and restore reserved stock exactly once on failure.
-- Checkout currently decrements tracked inventory when the order is created.
-- A transition from pending to failed is the one-time signal to release that reservation.

with ranked as (
  select id,
         row_number() over (
           partition by order_id
           order by created_at desc, id desc
         ) as rn
  from public.payment_transactions
  where provider = 'payfast'
    and status = 'pending'
    and order_id is not null
)
update public.payment_transactions t
set status = 'failed',
    provider_payload = coalesce(t.provider_payload, '{}'::jsonb)
      || jsonb_build_object('superseded_by_pending_attempt_cleanup', true),
    updated_at = now()
from ranked r
where t.id = r.id
  and r.rn > 1;

create unique index if not exists payment_transactions_one_pending_payfast_per_order
  on public.payment_transactions(order_id)
  where provider = 'payfast' and status = 'pending' and order_id is not null;

create or replace function public.fail_payfast_payment(
 p_transaction_id uuid,
 p_provider_payload jsonb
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
 select * into v_tx
 from public.payment_transactions
 where id=p_transaction_id and provider='payfast'
 for update;

 if not found then return false; end if;
 if v_tx.status='succeeded' then return false; end if;
 -- Repeated FAILED/CANCELLED ITNs must never release the same stock twice.
 if v_tx.status='failed' then return true; end if;

 update public.payment_transactions
 set status='failed',
     provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_provider_payload,'{}'::jsonb),
     updated_at=now()
 where id=p_transaction_id;

 if v_tx.order_id is not null then
   select * into v_order
   from public.orders
   where id=v_tx.order_id and store_id=v_tx.store_id
   for update;

   if found and v_order.payment_status<>'paid' then
     -- Release stock only on the first pending -> failed transition above.
     for v_item in
       select oi.product_id, oi.quantity
       from public.order_items oi
       where oi.order_id=v_order.id and oi.product_id is not null
     loop
       update public.products p
       set inventory_quantity=p.inventory_quantity+v_item.quantity,
           updated_at=now()
       where p.id=v_item.product_id
         and p.store_id=v_order.store_id
         and p.track_inventory=true
         and p.allow_backorder=false;
     end loop;

     update public.orders
     set payment_status='failed',
         status='cancelled',
         updated_at=now()
     where id=v_order.id and payment_status<>'paid';
   end if;
 end if;
 return true;
end; $$;

revoke all on function public.fail_payfast_payment(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fail_payfast_payment(uuid,jsonb) to service_role;
