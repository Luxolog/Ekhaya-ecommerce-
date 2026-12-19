create table if not exists public.elevate_site_audits (id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id) on delete cascade, owner_user_id uuid not null references auth.users(id) on delete cascade, website_url text not null, score integer not null check (score between 0 and 100), report jsonb not null, created_at timestamptz not null default now());
create index if not exists elevate_site_audits_store_created_idx on public.elevate_site_audits(store_id,created_at desc);
alter table public.elevate_site_audits enable row level security;
drop policy if exists "Store owners can read their Elevate audits" on public.elevate_site_audits;
drop policy if exists "Store owners can create their Elevate audits" on public.elevate_site_audits;
create policy "Store owners can read their Elevate audits" on public.elevate_site_audits for select using (owner_user_id=auth.uid() and exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid()));
create policy "Store owners can create their Elevate audits" on public.elevate_site_audits for insert with check (owner_user_id=auth.uid() and exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid()));
