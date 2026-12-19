alter table public.plans
  add column if not exists custom_email_setup_limit integer not null default 0
  check (custom_email_setup_limit >= 0);

-- Free users have no custom-domain or custom-email configuration entitlement.
-- Existing paid tiers receive an address-count allowance; customers choose the address names.
update public.plans
set custom_email_setup_limit = case code
  when 'starter' then 2
  when 'business' then 5
  when 'growth' then 10
  else 0
end,
custom_domain = case when code in ('business','growth') then true else false end,
professional_email = case when code in ('business','growth') then true else false end,
updated_at = now();

comment on column public.plans.custom_email_setup_limit is
  'Number of business email addresses a merchant may configure using their own mail provider. Ekhaya Digital does not host mailboxes.';
