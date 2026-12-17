-- M1: public storefronts may discover only whether EFT is enabled.
-- Merchant bank/account details must be returned only by an order-bound,
-- server-authorized payment flow after order creation.
drop view if exists public.storefront_eft_settings;

drop policy if exists "Public can read enabled EFT settings for published stores"
  on public.store_eft_settings;

revoke all privileges on table public.store_eft_settings from anon;
revoke select (
  store_id, enabled, bank_name, account_name, account_number,
  branch_code, account_type, payment_instructions, updated_at
) on public.store_eft_settings from anon;

-- Default SECURITY DEFINER view lets the view owner read the underlying table
-- while callers receive only the explicitly selected safe columns.
create view public.storefront_eft_settings as
select e.store_id, e.enabled
from public.store_eft_settings e
join public.stores s on s.id = e.store_id
where e.enabled = true and s.status = 'published';

grant select on public.storefront_eft_settings to anon, authenticated;
