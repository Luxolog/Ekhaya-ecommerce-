-- M1: public storefronts may discover only whether EFT is enabled.
-- Merchant bank/account details must be returned only by an authenticated,
-- order-bound payment flow after order creation.
drop view if exists public.storefront_eft_settings;

drop policy if exists "Public can read enabled EFT settings for published stores"
  on public.store_eft_settings;

revoke all privileges on table public.store_eft_settings from anon;
revoke select (
  store_id, enabled, bank_name, account_name, account_number,
  branch_code, account_type, payment_instructions, updated_at
) on public.store_eft_settings from anon;

create view public.storefront_eft_settings
with (security_invoker = true)
as
select e.store_id, e.enabled
from public.store_eft_settings e
join public.stores s on s.id = e.store_id
where e.enabled = true and s.status = 'published';

grant select on public.storefront_eft_settings to anon, authenticated;
