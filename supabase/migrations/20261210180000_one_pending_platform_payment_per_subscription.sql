-- A platform subscription must have at most one pending payment attempt.
-- This makes checkout retries reuse the existing attempt and prevents two
-- provider payment sessions from racing to activate the same subscription.
-- Failed/succeeded attempts no longer block a legitimate retry.
create unique index if not exists platform_subscription_payments_one_pending_per_subscription_uidx
  on public.platform_subscription_payments(subscription_id)
  where status = 'pending';
