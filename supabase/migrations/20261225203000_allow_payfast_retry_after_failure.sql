-- Permit a legitimate PayFast retry after a provider-reported failed attempt.
-- Order must still be pending fulfilment; terminal/cancelled orders remain blocked.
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
declare v_tx public.payment_transactions%rowtype; v_order public.orders%rowtype;
begin
 select * into v_tx from public.payment_transactions where id=p_transaction_id and provider='payfast' for update;
 if not found then return false; end if;
 select * into v_order from public.orders where id=v_tx.order_id and store_id=v_tx.store_id for update;
 if not found then return false; end if;
 if v_tx.status='succeeded' then return v_order.payment_status='paid'; end if;
 if v_tx.status<>'pending' or v_order.status<>'pending' or v_order.payment_status not in ('unpaid','failed') then return false; end if;
 if round(v_tx.amount,2)<>round(p_amount,2) or round(v_order.grand_total,2)<>round(p_amount,2) then return false; end if;
 update public.payment_transactions
 set status='succeeded',provider_transaction_id=p_provider_transaction_id,provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_payload,'{}'::jsonb),updated_at=now()
 where id=p_transaction_id;
 update public.orders set payment_status='paid',status='paid',updated_at=now() where id=v_order.id;
 return true;
end; $$;
revoke all on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) from public,anon,authenticated;
grant execute on function public.confirm_payfast_payment(uuid,text,numeric,jsonb) to service_role;
