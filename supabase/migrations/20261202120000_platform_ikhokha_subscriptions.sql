-- Add iKhokha as a second platform subscription payment provider.
-- This migration is additive and targets the existing Hub database.
alter table public.platform_subscription_payments
  drop constraint if exists platform_subscription_payments_provider_check;
alter table public.platform_subscription_payments
  add constraint platform_subscription_payments_provider_check
  check (provider in ('payfast','ikhokha'));

create or replace function public.confirm_platform_subscription_ikhokha(
  p_payment_id uuid,
  p_provider_transaction_id text,
  p_amount numeric,
  p_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment public.platform_subscription_payments%rowtype;
  v_subscription public.store_subscriptions%rowtype;
begin
  select * into v_payment from public.platform_subscription_payments
  where id = p_payment_id and provider = 'ikhokha' for update;
  if not found then return false; end if;
  if v_payment.status = 'succeeded' then
    return v_payment.provider_transaction_id = p_provider_transaction_id;
  end if;
  if v_payment.status <> 'pending'
     or round(v_payment.amount,2) <> round(p_amount,2)
     or p_provider_transaction_id is null or length(p_provider_transaction_id) = 0 then
    return false;
  end if;
  select * into v_subscription from public.store_subscriptions
  where id = v_payment.subscription_id and user_id = v_payment.user_id for update;
  if not found then return false; end if;

  update public.platform_subscription_payments
  set status='succeeded', provider_transaction_id=p_provider_transaction_id,
      provider_payload=coalesce(provider_payload,'{}'::jsonb)||coalesce(p_payload,'{}'::jsonb),
      updated_at=now()
  where id=p_payment_id;
  update public.store_subscriptions
  set status='active', billing_provider='ikhokha',
      current_period_start=now(), current_period_end=now()+interval '1 month',
      cancel_at_period_end=false, updated_at=now()
  where id=v_subscription.id;
  return true;
end;
$$;
revoke all on function public.confirm_platform_subscription_ikhokha(uuid,text,numeric,jsonb) from public,anon,authenticated;
grant execute on function public.confirm_platform_subscription_ikhokha(uuid,text,numeric,jsonb) to service_role;
