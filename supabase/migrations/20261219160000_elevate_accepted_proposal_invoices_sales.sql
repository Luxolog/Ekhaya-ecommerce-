create table if not exists public.elevate_invoices (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null unique references public.elevate_proposals(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  invoice_number bigint generated always as identity,
  client_name text not null,
  client_email text not null,
  title text not null,
  scope text not null,
  terms text not null default '',
  subtotal numeric(12,2) not null check (subtotal >= 0),
  tax_amount numeric(12,2) not null check (tax_amount >= 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  currency text not null default 'ZAR' check (currency = 'ZAR'),
  status text not null default 'issued' check (status in ('draft','issued','partially_paid','paid','overdue','cancelled')),
  issued_at timestamptz not null default now(),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, invoice_number)
);
create index if not exists elevate_invoices_owner_status_idx on public.elevate_invoices(owner_user_id,status,created_at desc);
alter table public.elevate_invoices enable row level security;
drop policy if exists "Store owners can read their Elevate invoices" on public.elevate_invoices;
create policy "Store owners can read their Elevate invoices" on public.elevate_invoices for select to authenticated using (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()));
grant select on public.elevate_invoices to authenticated;

create table if not exists public.elevate_sales (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null unique references public.elevate_invoices(id) on delete restrict,
  proposal_id uuid not null unique references public.elevate_proposals(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  client_name text not null,
  client_email text not null,
  sale_title text not null,
  amount numeric(12,2) not null check (amount >= 0),
  currency text not null default 'ZAR' check (currency = 'ZAR'),
  status text not null default 'confirmed' check (status in ('confirmed','cancelled','refunded')),
  recorded_at timestamptz not null default now()
);
alter table public.elevate_sales enable row level security;
drop policy if exists "Store owners can read their Elevate sales" on public.elevate_sales;
create policy "Store owners can read their Elevate sales" on public.elevate_sales for select to authenticated using (owner_user_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_user_id = auth.uid()));
grant select on public.elevate_sales to authenticated;

create or replace function public.convert_accepted_elevate_proposal(target_proposal_id uuid, requesting_owner_id uuid)
returns table(invoice_id uuid, invoice_number bigint, sale_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare p public.elevate_proposals%rowtype; i public.elevate_invoices%rowtype; s public.elevate_sales%rowtype;
begin
  select * into p from public.elevate_proposals where id = target_proposal_id and owner_user_id = requesting_owner_id for update;
  if not found then raise exception 'Proposal not found or access denied'; end if;
  if p.status <> 'accepted' then raise exception 'Only accepted proposals can be converted'; end if;
  if not exists (select 1 from public.stores where id=p.store_id and owner_user_id=requesting_owner_id) then raise exception 'Business ownership could not be verified'; end if;
  insert into public.elevate_invoices(proposal_id,store_id,owner_user_id,client_name,client_email,title,scope,terms,subtotal,tax_amount,total_amount,currency,due_date)
  values(p.id,p.store_id,p.owner_user_id,p.client_name,p.client_email,p.title,p.scope,p.terms,p.subtotal,p.tax_amount,p.total_amount,p.currency,p.valid_until)
  on conflict(proposal_id) do nothing;
  select * into i from public.elevate_invoices where proposal_id=p.id;
  insert into public.elevate_sales(invoice_id,proposal_id,store_id,owner_user_id,client_name,client_email,sale_title,amount,currency)
  values(i.id,p.id,p.store_id,p.owner_user_id,p.client_name,p.client_email,p.title,p.total_amount,p.currency)
  on conflict(proposal_id) do nothing;
  select * into s from public.elevate_sales where proposal_id=p.id;
  return query select i.id,i.invoice_number,s.id;
end;
$$;
revoke all on function public.convert_accepted_elevate_proposal(uuid,uuid) from public, anon, authenticated;
grant execute on function public.convert_accepted_elevate_proposal(uuid,uuid) to service_role;
