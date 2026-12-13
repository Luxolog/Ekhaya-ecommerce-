-- Ekhaya Elevate -> Ekhaya Hub prospect handoff foundation.
-- Branch-only migration: do not apply to a live database without owner approval.
create table if not exists public.owner_integration_nonces (
  nonce text primary key,
  integration_name text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists owner_integration_nonces_expiry_idx
  on public.owner_integration_nonces (expires_at);

create table if not exists public.elevate_prospect_conversions (
  id uuid primary key default gen_random_uuid(),
  source_system text not null default 'ekhaya-elevate',
  source_prospect_id text not null,
  source_owner_user_id text not null,
  request_id uuid not null unique,
  merchant_email text,
  merchant_name text not null,
  business_name text not null,
  business_website text,
  business_phone text,
  business_description text,
  status text not null default 'received'
    check (status in ('received','identity_matched','awaiting_signup','awaiting_email_verification','awaiting_subscription','ready_to_provision','provisioned','rejected','failed')),
  matched_auth_user_id uuid references auth.users(id) on delete set null,
  provisioned_store_id uuid references public.stores(id) on delete set null,
  failure_code text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source_system, source_prospect_id)
);
create index if not exists elevate_prospect_conversions_status_idx
  on public.elevate_prospect_conversions (status, created_at desc);
create index if not exists elevate_prospect_conversions_email_idx
  on public.elevate_prospect_conversions (lower(merchant_email));

alter table public.owner_integration_nonces enable row level security;
alter table public.elevate_prospect_conversions enable row level security;
revoke all on public.owner_integration_nonces from anon, authenticated;
revoke all on public.elevate_prospect_conversions from anon, authenticated;
grant all on public.owner_integration_nonces to service_role;
grant all on public.elevate_prospect_conversions to service_role;

create or replace function public.touch_elevate_conversion_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists elevate_prospect_conversions_touch_updated_at on public.elevate_prospect_conversions;
create trigger elevate_prospect_conversions_touch_updated_at
before update on public.elevate_prospect_conversions
for each row execute function public.touch_elevate_conversion_updated_at();
