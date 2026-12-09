create table if not exists public.platform_billing_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  plan_code text not null references public.plans(code),
  amount numeric(10,2) not null check (amount > 0),
  currency char(3) not null default 'ZAR',
  reference text not null unique,
  status text not null default 'pending' check (status in ('pending','success','failed','abandoned')),
  authorization_url text,
  access_code text,
  provider_transaction_id text,
  paid_at timestamptz,
  period_start timestamptz,
  period_end timestamptz,
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists platform_billing_transactions_user_created_idx
  on public.platform_billing_transactions(user_id, created_at desc);
create index if not exists platform_billing_transactions_reference_idx
  on public.platform_billing_transactions(reference);
alter table public.platform_billing_transactions enable row level security;
drop policy if exists "Users can read own platform billing transactions" on public.platform_billing_transactions;
create policy "Users can read own platform billing transactions"
  on public.platform_billing_transactions for select to authenticated
  using (user_id = (select auth.uid()));
drop trigger if exists set_updated_at on public.platform_billing_transactions;
create trigger set_updated_at before update on public.platform_billing_transactions
  for each row execute function public.set_updated_at();
