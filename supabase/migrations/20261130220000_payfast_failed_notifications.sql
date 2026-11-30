create or replace function public.fail_payfast_payment(
 p_transaction_id uuid,
 p_provider_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path=public,private
as $$
declare v_tx public.payment_transactions%rowtype; v_order public.orders%rowtype;
begin
 select * into v_tx from public.payment_transactions where id=p_transaction_id and provider='payfast' for update;
 if not found then return false; end if;
 if v_tx.status='succeeded' then return false; end if;
 if v_tx.status='failed' then return true; end if;
 update public.payment_transactions set status='failed',provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_provider_payload,'{}'::jsonb),updated_at=now() where id=p_transaction_id;
 if v_tx.order_id is not null then
  select * into v_order from public.orders where id=v_tx.order_id and store_id=v_tx.store_id for update;
  if found and v_order.payment_status<>'paid' then update public.orders set payment_status='failed',updated_at=now() where id=v_order.id; end if;
 end if;
 return true;
end; $$;
revoke all on function public.fail_payfast_payment(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fail_payfast_payment(uuid,jsonb) to service_role;
