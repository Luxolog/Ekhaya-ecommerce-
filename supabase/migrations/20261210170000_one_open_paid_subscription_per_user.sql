-- A merchant may have one open paid subscription at a time.
-- The automatically assigned Free subscription may coexist with a pending paid
-- checkout, but two paid entitlements/checkout requests must never be open.
-- Retain an existing active/trialing entitlement before a pending duplicate.
with ranked_paid_subscriptions as (
  select id,
         row_number() over (
           partition by user_id
           order by
             case status
               when 'active' then 1
               when 'trialing' then 2
               when 'past_due' then 3
               when 'pending' then 4
               else 5
             end,
             created_at desc,
             id
         ) as position
  from public.store_subscriptions
  where plan_code <> 'free'
    and status in ('pending','active','trialing','past_due')
)
update public.store_subscriptions ss
set status='expired',updated_at=now()
from ranked_paid_subscriptions ranked
where ranked.id=ss.id
  and ranked.position>1;

create unique index if not exists store_subscriptions_one_open_paid_plan_per_user_uidx
  on public.store_subscriptions(user_id)
  where plan_code <> 'free'
    and status in ('pending','active','trialing','past_due');
