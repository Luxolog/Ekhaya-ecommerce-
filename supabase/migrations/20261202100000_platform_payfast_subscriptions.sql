-- Platform-level PayFast billing for Ekhaya Hub subscriptions.
-- This is separate from merchant storefront payment credentials.

alter table public.store_subscriptions
  drop constraint if exists store_subscriptions_status_check;
alter table public.store_subscriptions
  add constraint store_subscriptions_status_check
  check (status in ('pending','trialing','active','past_due','cancelled','expired'));

-- A user may have only one open subscription at a time. This prevents
-- concurrent/retried checkout requests from creating duplicate subscriptions.
create unique index if not exists store_subscriptions_one_open_per_user_uidx
  on public.store_subscriptions(user_id)
  where plan_code <> 'free' and status in ('pending','trialing','active');

-- Merchants must not be able to grant themselves paid access by inserting/updating
-- their own subscription rows. Trusted server-side payment confirmation owns activation.
drop policy if exists "Users can create own subscription request" on public.store_subscriptions;
drop policy if exists "Users can update own subscriptions" on public.store_subscriptions;
revoke insert, update, delete on public.store_subscriptions from anon, authenticated;
grant select on public.store_subscriptions to authenticated;

create table if not exists public.platform_subscription_payments (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.store_subscriptions(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  provider text not null default 'payfast' check (provider = 'payfast'),
  merchant_payment_id uuid not null unique default gen_random_uuid(),
  provider_transaction_id text,
  amount numeric(10,2) not null check (amount >= 5),
  currency char(3) not null default 'ZAR' check (currency = 'ZAR'),
  status text not null default 'pending' check (status in ('pending','succeeded','failed')),
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists platform_subscription_payments_provider_tx_uidx
  on public.platform_subscription_payments(provider,provider_transaction_id)
  where provider_transaction_id is not null;
create unique index if not exists platform_subscription_payments_one_pending_per_subscription_uidx
  on public.platform_subscription_payments(subscription_id)
  where status = 'pending';
create index if not exists platform_subscription_payments_user_created_idx
  on public.platform_subscription_payments(user_id,created_at desc);
alter table public.platform_subscription_payments enable row level security;
revoke all on public.platform_subscription_payments from anon, authenticated, public;
grant all on public.platform_subscription_payments to service_role;
-- This migration may be replayed against an existing Hub database where
-- the original platform billing trigger is already present under its prior
-- migration version. Keep the migration safe in that case.
do $trigger$
begin
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.platform_subscription_payments'::regclass
      and tgname = 'set_updated_at_platform_subscription_payments'
      and not tgisinternal
  ) then
    create trigger set_updated_at_platform_subscription_payments
      before update on public.platform_subscription_payments
      for each row execute function public.set_updated_at();
  end if;
end;
$trigger$;

create or replace function public.confirm_platform_subscription_payfast(
  p_payment_id uuid,
  p_provider_transaction_id text,
  p_amount numeric,
  p_payload jsonb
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
  where id = p_payment_id and provider = 'payfast'
  for update;

  if not found then return false; end if;
  if v_payment.status = 'succeeded' then
    return v_payment.provider_transaction_id = p_provider_transaction_id;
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

  if not found or v_subscription.status <> 'pending' or v_subscription.billing_provider is distinct from 'payfast' then
    return false;
  end if;

  select p.monthly_price_zar into v_plan_price
  from public.plans p
  where p.code = v_subscription.plan_code and p.is_active;

  if not found or round(v_plan_price, 2) <> round(v_payment.amount, 2) then
    return false;
  end if;

  update public.store_subscriptions
  set status = 'expired', updated_at = now()
  where user_id = v_payment.user_id
    and id <> v_subscription.id
    and status in ('active', 'trialing', 'past_due');

  update public.store_subscriptions
  set status = 'active',
      billing_provider = 'payfast',
      current_period_start = now(),
      current_period_end = now() + interval '1 month',
      cancel_at_period_end = false,
      updated_at = now()
  where id = v_subscription.id
    and user_id = v_payment.user_id
    and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'Could not activate the pending PayFast subscription.';
  end if;

  update public.platform_subscription_payments
  set status = 'succeeded',
      provider_transaction_id = p_provider_transaction_id,
      provider_payload = coalesce(p_payload, '{}'::jsonb),
      updated_at = now()
  where id = v_payment.id and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'Could not confirm the pending PayFast payment.';
  end if;

  perform private.process_user_subscription_expiry(v_payment.user_id);
  return true;
end;
$$;
revoke all on function public.confirm_platform_subscription_payfast(uuid,text,numeric,jsonb) from public, anon, authenticated;
grant execute on function public.confirm_platform_subscription_payfast(uuid,text,numeric,jsonb) to service_role;

create or replace function public.fail_platform_subscription_payfast(
  p_payment_id uuid,
  p_payload jsonb
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_payment public.platform_subscription_payments%rowtype;
begin
  select * into v_payment from public.platform_subscription_payments
  where id = p_payment_id and provider = 'payfast' for update;
  if not found then return false; end if;
  if v_payment.status = 'succeeded' then return false; end if;
  update public.platform_subscription_payments
  set status = 'failed',
      provider_payload = coalesce(provider_payload,'{}'::jsonb) || coalesce(p_payload,'{}'::jsonb),
      updated_at = now()
  where id = p_payment_id;
  update public.store_subscriptions
  set status = 'past_due', updated_at = now()
  where id = v_payment.subscription_id and status = 'pending';
  return true;
end;
$$;
revoke all on function public.fail_platform_subscription_payfast(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.fail_platform_subscription_payfast(uuid,jsonb) to service_role;
