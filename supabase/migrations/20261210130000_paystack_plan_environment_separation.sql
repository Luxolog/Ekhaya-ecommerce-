-- Paystack test and live plans belong to different provider environments.
-- Keep separate references so a preview/test plan can never be reused with a live key.
alter table public.plans
  add column if not exists paystack_test_plan_code text,
  add column if not exists paystack_live_plan_code text;

create unique index if not exists plans_paystack_test_plan_code_uidx
  on public.plans(paystack_test_plan_code)
  where paystack_test_plan_code is not null;

create unique index if not exists plans_paystack_live_plan_code_uidx
  on public.plans(paystack_live_plan_code)
  where paystack_live_plan_code is not null;

comment on column public.plans.paystack_test_plan_code is
  'Paystack test-mode monthly plan code; never use with a live secret key.';
comment on column public.plans.paystack_live_plan_code is
  'Paystack live-mode monthly plan code; only use after explicit production approval.';
