-- Create the production stock-reservation ledger before payment functions use it.
-- The checkout RPC decrements tracked stock in the same transaction that inserts order items.
create table if not exists public.order_stock_reservations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid not null,
  product_id uuid not null references public.products(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  status text not null default 'reserved'
    check (status in ('reserved','committed','released')),
  reserved_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  settled_at timestamptz
);

create unique index if not exists order_stock_reservations_order_item_uidx
  on public.order_stock_reservations(order_item_id);
create index if not exists order_stock_reservations_order_status_idx
  on public.order_stock_reservations(order_id,status);
create index if not exists order_stock_reservations_expiry_idx
  on public.order_stock_reservations(expires_at)
  where status='reserved';

alter table public.order_stock_reservations enable row level security;
revoke all on public.order_stock_reservations from public,anon,authenticated;
grant all on public.order_stock_reservations to service_role;

-- A reservation is recorded for each tracked, non-backorder line in an unpaid order.
-- The checkout RPC performs the corresponding stock decrement in the same transaction.
create or replace function private.reserve_storefront_order_item_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  should_reserve boolean := false;
  order_store_id uuid;
begin
  select o.store_id into order_store_id
  from public.orders o
  where o.id = new.order_id
    and o.payment_status in ('unpaid','pending')
    and o.status in ('pending','payment_pending');

  if order_store_id is null then
    return new;
  end if;

  select (p.track_inventory and not p.allow_backorder)
    into should_reserve
  from public.products p
  where p.id = new.product_id
    and p.store_id = order_store_id;

  if coalesce(should_reserve,false) then
    insert into public.order_stock_reservations(
      order_id,order_item_id,product_id,store_id,quantity,status
    ) values (
      new.order_id,new.id,new.product_id,order_store_id,new.quantity,'reserved'
    )
    on conflict (order_item_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function private.reserve_storefront_order_item_stock() from public,anon,authenticated;
drop trigger if exists reserve_storefront_order_item_stock on public.order_items;
create trigger reserve_storefront_order_item_stock
after insert on public.order_items
for each row execute function private.reserve_storefront_order_item_stock();
