-- Allow one active paid entitlement and one pending payment attempt per user.
-- This permits upgrades while retaining protection against duplicate checkouts.
-- A past_due attempt remains blocking until it is expired or resolved.
drop index if exists public.store_subscriptions_one_open_paid_plan_per_user_uidx;

create unique index if not exists store_subscriptions_one_active_paid_entitlement_per_user_uidx
  on public.store_subscriptions(user_id)
  where plan_code <> 'free'
    and status in ('active','trialing');

create unique index if not exists store_subscriptions_one_pending_or_past_due_paid_attempt_per_user_uidx
  on public.store_subscriptions(user_id)
  where plan_code <> 'free'
    and status in ('pending','past_due');
