-- Elevate native workspace profile. One profile per Digital auth identity.
-- Store/merchant-specific Elevate records should use a separate store-scoped model
-- and membership checks; this profile must not grant access to store data.
create table if not exists public.elevate_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null check (char_length(trim(business_name)) between 1 and 160),
  website_url text,
  website_platform text not null default 'not_connected'
    check (website_platform in ('not_connected', 'woocommerce', 'shopify', 'wordpress', 'custom', 'other')),
  onboarding_status text not null default 'ready'
    check (onboarding_status in ('ready', 'connection_pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint elevate_accounts_website_url_protocol
    check (website_url is null or website_url ~* '^https?://')
);

alter table public.elevate_accounts enable row level security;
revoke all on public.elevate_accounts from anon;
grant select, insert, update on public.elevate_accounts to authenticated;

drop policy if exists "Users read own Elevate profile" on public.elevate_accounts;
create policy "Users read own Elevate profile"
  on public.elevate_accounts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users create own Elevate profile" on public.elevate_accounts;
create policy "Users create own Elevate profile"
  on public.elevate_accounts for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users update own Elevate profile" on public.elevate_accounts;
create policy "Users update own Elevate profile"
  on public.elevate_accounts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.set_elevate_accounts_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists elevate_accounts_updated_at on public.elevate_accounts;
create trigger elevate_accounts_updated_at
  before update on public.elevate_accounts
  for each row execute function public.set_elevate_accounts_updated_at();
