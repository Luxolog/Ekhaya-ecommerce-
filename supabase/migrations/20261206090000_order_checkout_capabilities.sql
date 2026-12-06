-- Guest checkout capabilities: only the browser that placed an order receives
-- the short-lived token required to initiate its payment.
create table if not exists public.order_checkout_tokens (
  order_id uuid primary key references public.orders(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.order_checkout_tokens enable row level security;
revoke all on public.order_checkout_tokens from public, anon, authenticated;

-- The server-side order API uses the service role after validating the public payload.
grant execute on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb) to service_role;
