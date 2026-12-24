-- Elevate account profile used by Ekhaya Digital's authenticated native workspace.
-- Compatible with the existing deployed profile shape (user_id primary key; no synthetic id).
create table if not exists public.elevate_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  business_name text,
  website_url text,
  website_platform text not null default 'not_connected',
  onboarding_status text not null default 'profile_pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint elevate_accounts_business_name_length
    check (business_name is null or char_length(business_name) <= 160),
  constraint elevate_accounts_website_url_length
    check (website_url is null or char_length(website_url) <= 2048),
  constraint elevate_accounts_website_platform_check
    check (website_platform in ('not_connected', 'woocommerce', 'shopify', 'wordpress', 'custom', 'other')),
  constraint elevate_accounts_onboarding_status_check
    check (onboarding_status in ('profile_pending', 'ready', 'connection_pending'))
);

alter table public.elevate_accounts enable row level security;
revoke all on public.elevate_accounts from anon;
grant select, insert, update on public.elevate_accounts to authenticated;

drop policy if exists "Elevate account owner can read own account" on public.elevate_accounts;
create policy "Elevate account owner can read own account"
  on public.elevate_accounts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Elevate account owner can create own account" on public.elevate_accounts;
create policy "Elevate account owner can create own account"
  on public.elevate_accounts for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Elevate account owner can update own account" on public.elevate_accounts;
create policy "Elevate account owner can update own account"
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
