-- Merchant-managed offline EFT details. Public storefronts can read only enabled display fields.
create table if not exists public.store_eft_settings (
  store_id uuid primary key references public.stores(id) on delete cascade,
  enabled boolean not null default false,
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  branch_code text not null default '',
  account_type text not null default '',
  payment_instructions text not null default '',
  updated_at timestamptz not null default now(),
  constraint store_eft_settings_bank_name_length check (length(bank_name) <= 80),
  constraint store_eft_settings_account_name_length check (length(account_name) <= 120),
  constraint store_eft_settings_account_number_length check (length(account_number) <= 40),
  constraint store_eft_settings_branch_code_length check (length(branch_code) <= 20),
  constraint store_eft_settings_account_type_length check (length(account_type) <= 40),
  constraint store_eft_settings_instructions_length check (length(payment_instructions) <= 500)
);
alter table public.store_eft_settings enable row level security;
revoke all on public.store_eft_settings from anon, public;
grant select, insert, update on public.store_eft_settings to authenticated;
drop policy if exists "Store managers read EFT settings" on public.store_eft_settings;
create policy "Store managers read EFT settings" on public.store_eft_settings
for select to authenticated using (private.is_store_manager(store_id));
drop policy if exists "Store managers insert EFT settings" on public.store_eft_settings;
create policy "Store managers insert EFT settings" on public.store_eft_settings
for insert to authenticated with check (private.is_store_manager(store_id));
drop policy if exists "Store managers update EFT settings" on public.store_eft_settings;
create policy "Store managers update EFT settings" on public.store_eft_settings
for update to authenticated using (private.is_store_manager(store_id))
with check (private.is_store_manager(store_id));
create or replace view public.storefront_eft_settings as
select store_id, bank_name, account_name, account_number, branch_code,
       account_type, payment_instructions
from public.store_eft_settings e
join public.stores s on s.id = e.store_id
where e.enabled = true and s.status = 'published';
grant select on public.storefront_eft_settings to anon, authenticated;
