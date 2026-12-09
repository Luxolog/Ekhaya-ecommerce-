-- Ekhaya Hub commerce operations: invoice snapshots, order history and reliable notifications.
-- Customer-facing order creation and email delivery are handled by trusted server-side services.

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete restrict,
  order_id uuid not null references public.orders(id) on delete restrict,
  invoice_number bigint generated always as identity,
  status text not null default 'issued' check (status in ('issued','void')),
  currency char(3) not null default 'ZAR',
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount_total numeric(12,2) not null default 0 check (discount_total >= 0),
  shipping_total numeric(12,2) not null default 0 check (shipping_total >= 0),
  tax_total numeric(12,2) not null default 0 check (tax_total >= 0),
  grand_total numeric(12,2) not null check (grand_total >= 0),
  seller_snapshot jsonb not null default '{}'::jsonb,
  customer_snapshot jsonb not null default '{}'::jsonb,
  line_items_snapshot jsonb not null default '[]'::jsonb,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(store_id, invoice_number),
  unique(order_id)
);

create index if not exists invoices_store_issued_idx
  on public.invoices(store_id, issued_at desc);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete restrict,
  order_id uuid not null references public.orders(id) on delete cascade,
  previous_status text,
  new_status text not null check (new_status in ('pending','payment_pending','paid','processing','fulfilled','completed','cancelled','refunded')),
  note text,
  actor_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists order_status_history_order_idx
  on public.order_status_history(order_id, created_at desc);

alter table public.notification_queue
  add column if not exists dedupe_key text,
  add column if not exists provider_message_id text;

create unique index if not exists notification_queue_dedupe_idx
  on public.notification_queue(store_id, dedupe_key)
  where dedupe_key is not null;

alter table public.invoices enable row level security;
alter table public.order_status_history enable row level security;

drop policy if exists "Members can view invoices" on public.invoices;
create policy "Members can view invoices"
  on public.invoices for select to authenticated
  using (private.is_store_member(store_id));

drop policy if exists "Managers can view order status history" on public.order_status_history;
create policy "Managers can view order status history"
  on public.order_status_history for select to authenticated
  using (private.is_store_manager(store_id));

grant select on public.invoices to authenticated;
grant select on public.order_status_history to authenticated;

comment on table public.invoices is
  'Immutable invoice snapshots generated for customer orders; only trusted server-side code may issue or void invoices.';
comment on table public.order_status_history is
  'Append-only order status history for merchant auditability and customer notification workflows.';
comment on column public.notification_queue.dedupe_key is
  'Optional idempotency key preventing duplicate notification enqueue operations.';

