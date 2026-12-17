-- Critical EFT privacy correction: public storefronts may discover only whether
-- EFT is enabled. Merchant bank/account details are private and must be read
-- only through an order-bound, server-authorized payment page.
--
-- This migration is additive and intentionally does not expose bank details
-- through a replacement public RPC or view.

drop view if exists public.storefront_eft_settings;

drop policy if exists "Public can read enabled EFT settings for published stores"
  on public.store_eft_settings;

revoke all privileges on table public.store_eft_settings from anon;
revoke select (
  store_id, enabled, bank_name, account_name, account_number,
  branch_code, account_type, payment_instructions, updated_at
) on public.store_eft_settings from anon;

-- Keep a minimal public view for checkout display. It exposes no bank fields.
create view public.storefront_eft_settings
with (security_invoker = true)
as
select
  e.store_id,
  e.enabled
from public.store_eft_settings e
join public.stores s on s.id = e.store_id
where e.enabled = true
  and s.status = 'published';

grant select on public.storefront_eft_settings to anon, authenticated;

-- Reassert authenticated merchant access through existing manager RLS policies.
-- Do not add any anon policy or grants for the underlying bank-detail table.
