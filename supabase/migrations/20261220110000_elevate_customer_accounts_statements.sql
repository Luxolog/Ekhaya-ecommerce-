create table if not exists public.elevate_customers (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  full_name text not null check(length(trim(full_name)) between 1 and 160),
  email text not null check(length(trim(email)) between 3 and 254),
  phone text not null default '',
  billing_address text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id,email)
);
create index if not exists elevate_customers_owner_name_idx on public.elevate_customers(owner_user_id,full_name);
alter table public.elevate_customers enable row level security;
drop policy if exists "Store owners can read their Elevate customers" on public.elevate_customers;
drop policy if exists "Store owners can create their Elevate customers" on public.elevate_customers;
drop policy if exists "Store owners can update their Elevate customers" on public.elevate_customers;
create policy "Store owners can read their Elevate customers" on public.elevate_customers for select to authenticated using(owner_user_id=auth.uid() and exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid()));
create policy "Store owners can create their Elevate customers" on public.elevate_customers for insert to authenticated with check(owner_user_id=auth.uid() and exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid()));
create policy "Store owners can update their Elevate customers" on public.elevate_customers for update to authenticated using(owner_user_id=auth.uid() and exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid())) with check(owner_user_id=auth.uid() and exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=auth.uid()));
grant select,insert,update on public.elevate_customers to authenticated;

-- Safely seed a customer directory from existing proposals and invoices.
insert into public.elevate_customers(store_id,owner_user_id,full_name,email)
select store_id,owner_user_id,trim(client_name),lower(trim(client_email))
from public.elevate_proposals
where trim(client_email) <> ''
on conflict(store_id,email) do nothing;
insert into public.elevate_customers(store_id,owner_user_id,full_name,email)
select store_id,owner_user_id,trim(client_name),lower(trim(client_email))
from public.elevate_invoices
where trim(client_email) <> ''
on conflict(store_id,email) do nothing;

-- Customer records are connected to invoice history by store and normalized email.
create or replace view public.elevate_customer_account_summary
with (security_invoker=true)
as
select c.id as customer_id,c.store_id,c.owner_user_id,c.full_name,c.email,c.phone,c.billing_address,c.notes,c.created_at,
  coalesce(inv.invoice_count,0)::bigint as invoice_count,
  coalesce(inv.invoiced_total,0)::numeric(12,2) as invoiced_total,
  coalesce(payments.paid_total,0)::numeric(12,2) as paid_total,
  greatest(coalesce(inv.invoiced_total,0)-coalesce(payments.paid_total,0),0)::numeric(12,2) as outstanding_balance,
  inv.latest_invoice_at
from public.elevate_customers c
left join lateral (
  select count(*) as invoice_count,sum(i.total_amount) as invoiced_total,max(i.issued_at) as latest_invoice_at
  from public.elevate_invoices i where i.store_id=c.store_id and lower(trim(i.client_email))=lower(trim(c.email)) and i.status <> 'cancelled'
) inv on true
left join lateral (
  select sum(p.amount) as paid_total
  from public.elevate_invoice_payments p
  join public.elevate_invoices i on i.id=p.invoice_id
  where i.store_id=c.store_id and lower(trim(i.client_email))=lower(trim(c.email)) and i.status <> 'cancelled'
) payments on true;
grant select on public.elevate_customer_account_summary to authenticated;
