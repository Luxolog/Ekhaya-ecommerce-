create table if not exists public.elevate_proposals (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  client_name text not null check (length(trim(client_name)) between 1 and 160),
  client_email text not null check (length(trim(client_email)) between 3 and 254),
  title text not null check (length(trim(title)) between 1 and 180),
  introduction text not null default '',
  scope text not null default '',
  terms text not null default '',
  line_items jsonb not null default '[]'::jsonb check (jsonb_typeof(line_items) = 'array'),
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(12,2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12,2) not null default 0 check (total_amount >= 0),
  currency text not null default 'ZAR' check (currency = 'ZAR'),
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined','changes_requested')),
  valid_until date,
  public_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists elevate_proposals_store_created_idx on public.elevate_proposals(store_id, created_at desc);
create index if not exists elevate_proposals_owner_status_idx on public.elevate_proposals(owner_user_id, status, created_at desc);
alter table public.elevate_proposals enable row level security;
drop policy if exists "Store owners can read their Elevate proposals" on public.elevate_proposals;
drop policy if exists "Store owners can create their Elevate proposals" on public.elevate_proposals;
drop policy if exists "Store owners can update their Elevate proposals" on public.elevate_proposals;
create policy "Store owners can read their Elevate proposals" on public.elevate_proposals for select using (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()));
create policy "Store owners can create their Elevate proposals" on public.elevate_proposals for insert with check (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()));
create policy "Store owners can update their Elevate proposals" on public.elevate_proposals for update using (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid())) with check (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()));
