-- iKhokha is a supported platform subscription provider.
alter table public.store_subscriptions
  drop constraint if exists store_subscriptions_billing_provider_check;
alter table public.store_subscriptions
  add constraint store_subscriptions_billing_provider_check
  check (billing_provider = any (array['payfast','paystack','yoco','manual','ikhokha']::text[]));

-- Complete subscription expiry and make iKhokha confirmation atomic and plan-price-bound.

create or replace function private.process_user_subscription_expiry(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  expired_count integer := 0;
  free_created integer := 0;
  products_adjusted integer := 0;
  paid_plan_active boolean := false;
  free_max_products integer := 5;
begin
  if p_user_id is null then
    raise exception 'User ID is required' using errcode = '22004';
  end if;

  select p.max_products into free_max_products
  from public.plans p
  where p.code = 'free' and p.is_active;
  if free_max_products is null then free_max_products := 5; end if;

  update public.store_subscriptions
  set status = 'expired', updated_at = now()
  where user_id = p_user_id
    and status in ('active', 'trialing', 'past_due')
    and plan_code <> 'free'
    and current_period_end is not null
    and current_period_end <= now();
  get diagnostics expired_count = row_count;

  select exists (
    select 1
    from public.store_subscriptions ss
    join public.plans p on p.code = ss.plan_code
    where ss.user_id = p_user_id
      and ss.status in ('active', 'trialing')
      and p.code <> 'free'
      and p.is_active
      and (ss.current_period_end is null or ss.current_period_end > now())
  ) into paid_plan_active;

  if paid_plan_active then
    update public.products p
    set status = coalesce(p.metadata ->> 'plan_locked_previous_status', 'published'),
        metadata = coalesce(p.metadata, '{}'::jsonb) - 'plan_locked' - 'plan_locked_previous_status',
        updated_at = now()
    from public.stores s
    where s.id = p.store_id
      and s.owner_user_id = p_user_id
      and coalesce(p.metadata ->> 'plan_locked', 'false') = 'true';
    get diagnostics products_adjusted = row_count;
  elsif expired_count > 0 then
    with ranked as (
      select p.id,
             row_number() over (order by p.created_at, p.id) as position
      from public.products p
      join public.stores s on s.id = p.store_id
      where s.owner_user_id = p_user_id
        and p.status <> 'archived'
    )
    update public.products p
    set status = case
          when ranked.position > free_max_products then 'draft'
          when coalesce(p.metadata ->> 'plan_locked', 'false') = 'true'
            then coalesce(p.metadata ->> 'plan_locked_previous_status', 'published')
          else p.status
        end,
        metadata = case
          when ranked.position > free_max_products then
            coalesce(p.metadata, '{}'::jsonb) ||
            jsonb_build_object(
              'plan_locked', true,
              'plan_locked_previous_status',
              coalesce(p.metadata ->> 'plan_locked_previous_status', p.status)
            )
          else coalesce(p.metadata, '{}'::jsonb) - 'plan_locked' - 'plan_locked_previous_status'
        end,
        updated_at = now()
    from ranked
    where ranked.id = p.id;
    get diagnostics products_adjusted = row_count;

    insert into public.store_subscriptions(user_id, plan_code, status, billing_provider, current_period_start)
    select p_user_id, 'free', 'active', 'manual', now()
    where not exists (
      select 1
      from public.store_subscriptions ss
      where ss.user_id = p_user_id
        and ss.status in ('active', 'trialing')
    );
    get diagnostics free_created = row_count;
  end if;

  return jsonb_build_object(
    'expired_subscriptions', expired_count,
    'free_subscriptions_created', free_created,
    'products_adjusted', products_adjusted,
    'paid_plan_active', paid_plan_active
  );
end;
$function$;

revoke all on function private.process_user_subscription_expiry(uuid) from public, anon, authenticated;

create or replace function public.process_my_trial_expiry()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  perform private.process_user_subscription_expiry(uid);
end;
$function$;

revoke all on function public.process_my_trial_expiry() from public, anon;
grant execute on function public.process_my_trial_expiry() to authenticated;

create or replace function public.process_expired_platform_subscriptions()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid;
  v_result jsonb;
  v_users_processed integer := 0;
  v_subscriptions_expired integer := 0;
  v_free_subscriptions_created integer := 0;
begin
  for v_user_id in
    select distinct ss.user_id
    from public.store_subscriptions ss
    where ss.status in ('active', 'trialing', 'past_due')
      and ss.plan_code <> 'free'
      and ss.current_period_end is not null
      and ss.current_period_end <= now()
  loop
    v_result := private.process_user_subscription_expiry(v_user_id);
    v_users_processed := v_users_processed + 1;
    v_subscriptions_expired := v_subscriptions_expired + coalesce((v_result ->> 'expired_subscriptions')::integer, 0);
    v_free_subscriptions_created := v_free_subscriptions_created + coalesce((v_result ->> 'free_subscriptions_created')::integer, 0);
  end loop;

  return jsonb_build_object(
    'users_processed', v_users_processed,
    'subscriptions_expired', v_subscriptions_expired,
    'free_subscriptions_created', v_free_subscriptions_created
  );
end;
$function$;

revoke all on function public.process_expired_platform_subscriptions() from public, anon, authenticated;
grant execute on function public.process_expired_platform_subscriptions() to service_role;

create or replace function public.confirm_platform_subscription_ikhokha(
  p_payment_id uuid,
  p_provider_transaction_id text,
  p_amount numeric,
  p_payload jsonb default '{}'::jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_payment public.platform_subscription_payments%rowtype;
  v_subscription public.store_subscriptions%rowtype;
  v_plan_price numeric;
  v_updated integer := 0;
begin
  select * into v_payment
  from public.platform_subscription_payments
  where id = p_payment_id and provider = 'ikhokha'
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

  if not found or v_subscription.status <> 'pending' or v_subscription.billing_provider is distinct from 'ikhokha' then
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
      billing_provider = 'ikhokha',
      current_period_start = now(),
      current_period_end = now() + interval '1 month',
      trial_ends_at = null,
      cancel_at_period_end = false,
      updated_at = now()
  where id = v_subscription.id
    and user_id = v_payment.user_id
    and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'Could not activate the pending iKhokha subscription.';
  end if;

  update public.platform_subscription_payments
  set status = 'succeeded',
      provider_transaction_id = p_provider_transaction_id,
      provider_payload = coalesce(p_payload, '{}'::jsonb),
      paid_at = coalesce(paid_at, now()),
      updated_at = now()
  where id = v_payment.id and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'Could not confirm the pending iKhokha payment.';
  end if;

  perform private.process_user_subscription_expiry(v_payment.user_id);
  return true;
end;
$function$;

revoke all on function public.confirm_platform_subscription_ikhokha(uuid, text, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.confirm_platform_subscription_ikhokha(uuid, text, numeric, jsonb) to service_role;
