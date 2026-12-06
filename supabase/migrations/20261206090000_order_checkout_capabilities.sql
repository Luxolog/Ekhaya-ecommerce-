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

-- Create the order and its checkout capability in one database transaction.
-- A failed token insert therefore rolls back the order and inventory changes too.
create or replace function public.place_storefront_order_with_checkout_token(
  p_store_slug text,
  p_customer jsonb,
  p_items jsonb,
  p_customer_note text,
  p_shipping_address jsonb,
  p_token_hash text
)
returns table(
  order_id uuid,
  order_number bigint,
  subtotal numeric,
  shipping_total numeric,
  grand_total numeric
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid checkout authorisation.';
  end if;

  return query
  select placed.order_id, placed.order_number, placed.subtotal,
         placed.shipping_total, placed.grand_total
  from public.place_storefront_order(
    p_store_slug, p_customer, p_items, p_customer_note, p_shipping_address
  ) as placed;

  insert into public.order_checkout_tokens(order_id, token_hash, expires_at)
  values (order_id, p_token_hash, now() + interval '30 minutes');
end;
$$;

revoke all on function public.place_storefront_order_with_checkout_token(text,jsonb,jsonb,text,jsonb,text) from public, anon, authenticated;
grant execute on function public.place_storefront_order_with_checkout_token(text,jsonb,jsonb,text,jsonb,text) to service_role;

-- Prevent simultaneous pending PayFast transactions for the same order.
-- A failed attempt can be retried; a pending attempt must settle first.
create unique index if not exists payment_transactions_one_pending_payfast_per_order_uidx
on public.payment_transactions(order_id)
where provider = 'payfast' and status = 'pending' and order_id is not null;
