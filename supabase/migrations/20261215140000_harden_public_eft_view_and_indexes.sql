-- Harden public EFT display with invoker permissions and row-level filtering.
-- Public visitors can read only the bank-detail columns for enabled EFT settings
-- attached to published stores. Merchant management continues through the
-- existing authenticated manager policies on the base table.

grant select (id, status) on public.stores to anon;
grant select (
  store_id, enabled, bank_name, account_name, account_number,
  branch_code, account_type, payment_instructions
) on public.store_eft_settings to anon;

drop policy if exists "Public can read enabled EFT settings for published stores"
  on public.store_eft_settings;
create policy "Public can read enabled EFT settings for published stores"
on public.store_eft_settings
for select
to anon, authenticated
using (
  enabled = true
  and exists (
    select 1
    from public.stores s
    where s.id = store_eft_settings.store_id
      and s.status = 'published'
  )
);

create or replace view public.storefront_eft_settings
with (security_invoker = true)
as
select
  e.store_id,
  e.bank_name,
  e.account_name,
  e.account_number,
  e.branch_code,
  e.account_type,
  e.payment_instructions
from public.store_eft_settings e
join public.stores s on s.id = e.store_id
where e.enabled = true
  and s.status = 'published';

grant select on public.storefront_eft_settings to anon, authenticated;

-- The constraint already creates this unique index. Remove only the duplicate
-- standalone index; the UNIQUE constraint and its backing index remain intact.
drop index if exists public.order_stock_reservations_order_item_uidx;
