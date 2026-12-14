-- Paystack recurring subscription foundation for Ekhaya Hub.
-- Plan codes are provisioned in Paystack by the server and stored on the plan row.
alter table public.plans
  add column if not exists paystack_plan_code text;
create unique index if not exists plans_paystack_plan_code_uidx
  on public.plans(paystack_plan_code)
  where paystack_plan_code is not null;

alter table public.platform_subscription_payments
  drop constraint if exists platform_subscription_payments_provider_check;
alter table public.platform_subscription_payments
  add constraint platform_subscription_payments_provider_check
  check (provider in ('payfast','ikhokha','paystack'));

create unique index if not exists store_subscriptions_paystack_reference_uidx
  on public.store_subscriptions(provider_subscription_reference)
  where billing_provider = 'paystack' and provider_subscription_reference is not null;

create table if not exists public.platform_subscription_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider = 'paystack'),
  event_hash text not null,
  event_name text not null,
  provider_reference text,
  payload jsonb not null default '{}'::jsonb,
  processing_status text not null default 'received'
    check (processing_status in ('received','processed','failed')),
  processing_error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(provider,event_hash)
);
alter table public.platform_subscription_webhook_events enable row level security;
revoke all on public.platform_subscription_webhook_events from public, anon, authenticated;
grant all on public.platform_subscription_webhook_events to service_role;

create or replace function public.confirm_platform_subscription_paystack(
  p_payment_id uuid,
  p_provider_transaction_id text,
  p_amount numeric,
  p_payload jsonb default '{}'::jsonb,
  p_subscription_reference text default null,
  p_customer_reference text default null,
  p_period_end timestamptz default null
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.platform_subscription_payments%rowtype;
  v_subscription public.store_subscriptions%rowtype;
  v_plan_price numeric;
  v_updated integer := 0;
begin
  select * into v_payment
  from public.platform_subscription_payments
  where id = p_payment_id and provider = 'paystack'
  for update;

  if not found then return false; end if;
  if v_payment.status = 'succeeded' then
    if v_payment.provider_transaction_id is distinct from p_provider_transaction_id then
      return false;
    end if;
    update public.store_subscriptions
    set provider_customer_reference = coalesce(p_customer_reference,provider_customer_reference),
        provider_subscription_reference = coalesce(p_subscription_reference,provider_subscription_reference),
        current_period_end = coalesce(p_period_end,current_period_end),
        updated_at = now()
    where id = v_payment.subscription_id and user_id = v_payment.user_id;
    perform private.process_user_subscription_expiry(v_payment.user_id);
    return true;
  end if;

  if v_payment.status <> 'pending'
     or p_provider_transaction_id is null
     or length(trim(p_provider_transaction_id)) = 0
     or p_amount is null
     or round(v_payment.amount, 2) <> round(p_amount, 2)
     or (v_payment.provider_transaction_id is not null and v_payment.provider_transaction_id <> p_provider_transaction_id) then
    return false;
  end if;

  select * into v_subscription
  from public.store_subscriptions
  where id = v_payment.subscription_id
    and user_id = v_payment.user_id
  for update;

  if not found
     or v_subscription.billing_provider is distinct from 'paystack'
     or v_subscription.status not in ('pending','active','past_due') then
    return false;
  end if;

  select p.monthly_price_zar into v_plan_price
  from public.plans p
  where p.code = v_subscription.plan_code and p.is_active;

  if not found or round(v_plan_price, 2) <> round(v_payment.amount, 2) then
    return false;
  end if;

  if v_subscription.status = 'pending' then
    update public.store_subscriptions
    set status = 'expired', updated_at = now()
    where user_id = v_payment.user_id
      and id <> v_subscription.id
      and status in ('active','trialing','past_due');
  end if;

  update public.store_subscriptions
  set status = 'active',
      provider_customer_reference = coalesce(p_customer_reference,provider_customer_reference),
      provider_subscription_reference = coalesce(p_subscription_reference,provider_subscription_reference),
      current_period_start = case
        when v_subscription.status = 'pending' then now()
        else coalesce(current_period_end,now())
      end,
      current_period_end = coalesce(
        p_period_end,
        case
          when current_period_end is not null then current_period_end + interval '1 month'
          else now() + interval '1 month'
        end
      ),
      updated_at = now()
  where id = v_subscription.id
    and user_id = v_payment.user_id
    and status in ('pending','active','past_due');
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'Could not activate or renew the Paystack subscription.';
  end if;

  update public.platform_subscription_payments
  set status = 'succeeded',
      provider_transaction_id = p_provider_transaction_id,
      provider_payload = coalesce(p_payload,'{}'::jsonb),
      updated_at = now()
  where id = v_payment.id and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'Could not confirm the Paystack payment.';
  end if;

  -- Apply the newly active plan's store and product quotas atomically.
  perform private.process_user_subscription_expiry(v_payment.user_id);
  return true;
end;
$$;
revoke all on function public.confirm_platform_subscription_paystack(uuid,text,numeric,jsonb,text,text,timestamptz) from public,anon,authenticated;
grant execute on function public.confirm_platform_subscription_paystack(uuid,text,numeric,jsonb,text,text,timestamptz) to service_role;

create or replace function public.fail_platform_subscription_paystack(
  p_payment_id uuid,
  p_payload jsonb default '{}'::jsonb
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.platform_subscription_payments%rowtype;
begin
  select * into v_payment
  from public.platform_subscription_payments
  where id = p_payment_id and provider = 'paystack'
  for update;

  if not found or v_payment.status = 'succeeded' then return false; end if;

  update public.platform_subscription_payments
  set status = 'failed',
      provider_payload = coalesce(provider_payload,'{}'::jsonb) || coalesce(p_payload,'{}'::jsonb),
      updated_at = now()
  where id = p_payment_id and status = 'pending';

  update public.store_subscriptions
  set status = 'past_due', updated_at = now()
  where id = v_payment.subscription_id and status in ('pending','active');

  return true;
end;
$$;
revoke all on function public.fail_platform_subscription_paystack(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.fail_platform_subscription_paystack(uuid,jsonb) to service_role;

-- Resolve the account for Paystack's subscription.create event without
-- exposing auth.users to application clients.
create or replace function public.find_platform_user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where lower(u.email) = lower(trim(p_email))
    and u.deleted_at is null
  order by u.created_at desc
  limit 1;
$$;
revoke all on function public.find_platform_user_id_by_email(text) from public,anon,authenticated;
grant execute on function public.find_platform_user_id_by_email(text) to service_role;
