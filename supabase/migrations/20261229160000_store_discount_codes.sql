-- Store-scoped coupon codes for checkout promotions.
create table if not exists public.store_discount_codes (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  code text not null,
  discount_type text not null check (discount_type in ('percentage','fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  minimum_subtotal numeric(12,2) not null default 0 check (minimum_subtotal >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  usage_count integer not null default 0 check (usage_count >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, code),
  check (expires_at is null or starts_at is null or expires_at > starts_at),
  check (discount_type <> 'percentage' or discount_value <= 100)
);
create index if not exists store_discount_codes_store_active_idx on public.store_discount_codes(store_id, active);
alter table public.store_discount_codes enable row level security;
drop policy if exists store_discount_codes_merchant_manage on public.store_discount_codes;
create policy store_discount_codes_merchant_manage on public.store_discount_codes
  for all to authenticated using (private.is_store_member(store_id)) with check (private.is_store_member(store_id));
grant select, insert, update, delete on public.store_discount_codes to authenticated;
revoke all on public.store_discount_codes from anon;
comment on table public.store_discount_codes is 'Merchant-managed discount coupons. Checkout validation and usage counters must be enforced server-side.';
