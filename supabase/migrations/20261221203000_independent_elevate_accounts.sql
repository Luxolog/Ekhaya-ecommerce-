-- Independent Elevate SaaS customer profile on the same Supabase Auth identity as Ekhaya Digital.
-- Registration choice provisions an Elevate workspace without creating an Ekhaya store.
create table if not exists public.elevate_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  business_name text,
  website_url text,
  website_platform text not null default 'not_connected'
    check (website_platform in ('not_connected','woocommerce','shopify','wordpress','custom','other')),
  onboarding_status text not null default 'profile_pending'
    check (onboarding_status in ('profile_pending','ready','connection_pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint elevate_accounts_website_url_length check (website_url is null or length(website_url) <= 2048),
  constraint elevate_accounts_business_name_length check (business_name is null or length(business_name) <= 160)
);

alter table public.elevate_accounts enable row level security;

drop policy if exists "Elevate account owner can read own account" on public.elevate_accounts;
create policy "Elevate account owner can read own account"
  on public.elevate_accounts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Elevate account owner can create own account" on public.elevate_accounts;\ncreate policy "Elevate account owner can create own account"\n  on public.elevate_accounts for insert to authenticated\n  with check (user_id = (select auth.uid()));\n\ndrop policy if exists "Elevate account owner can update own account" on public.elevate_accounts;
create policy "Elevate account owner can update own account"
  on public.elevate_accounts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update on public.elevate_accounts to authenticated;

create or replace function public.provision_elevate_account_for_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'signup_journey' = 'elevate' then
    insert into public.elevate_accounts (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists provision_elevate_account_after_auth_signup on auth.users;
create trigger provision_elevate_account_after_auth_signup
  after insert on auth.users
  for each row execute function public.provision_elevate_account_for_signup();

create or replace function public.touch_elevate_account_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists elevate_account_updated_at on public.elevate_accounts;
create trigger elevate_account_updated_at
  before update on public.elevate_accounts
  for each row execute function public.touch_elevate_account_updated_at();
