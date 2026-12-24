create table if not exists public.elevate_marketing_profiles (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null default '',
  business_category text not null default '',
  business_description text not null default '',
  public_phone text not null default '',
  public_email text not null default '',
  website_url text not null default '',
  service_area text not null default '',
  google_business_profile_url text not null default '',
  google_status text not null default 'not_started' check (google_status in ('not_started','in_progress','verification_pending','verified','needs_attention')),
  marketing_goal text not null default 'local_discovery',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id)
);

alter table public.elevate_marketing_profiles enable row level security;

create policy "Store owners and members can view Elevate profiles"
  on public.elevate_marketing_profiles for select
  using (
    exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())
    or exists (select 1 from public.store_members sm where sm.store_id = store_id and sm.user_id = auth.uid())
  );

create policy "Store owners can create Elevate profiles"
  on public.elevate_marketing_profiles for insert
  with check (
    owner_user_id = auth.uid()
    and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())
  );

create policy "Store owners can update Elevate profiles"
  on public.elevate_marketing_profiles for update
  using (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()))
  with check (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()));

create index if not exists elevate_marketing_profiles_owner_idx on public.elevate_marketing_profiles(owner_user_id);
create index if not exists elevate_marketing_profiles_store_idx on public.elevate_marketing_profiles(store_id);
