-- Release inventory reservations for abandoned unpaid orders.
-- The reservation row lock and status transition make concurrent workers idempotent.
create or replace function public.release_expired_order_stock_reservations(p_limit integer default 100)
returns integer
language plpgsql
security definer
set search_path=public,private
as $$
declare
  v_reservation public.order_stock_reservations%rowtype;
  v_released integer := 0;
begin
  if p_limit is null or p_limit < 1 or p_limit > 1000 then
    raise exception 'Reservation release batch size must be between 1 and 1000.';
  end if;

  for v_reservation in
    select r.*
    from public.order_stock_reservations r
    join public.orders o on o.id=r.order_id and o.store_id=r.store_id
    where r.status='reserved'
      and r.expires_at <= now()
      and o.payment_status in ('unpaid','pending')
    order by r.expires_at, r.id
    limit p_limit
    for update of r skip locked
  loop
    update public.products
    set inventory_quantity=inventory_quantity+v_reservation.quantity,
        updated_at=now()
    where id=v_reservation.product_id
      and store_id=v_reservation.store_id;

    update public.order_stock_reservations
    set status='released', settled_at=now()
    where id=v_reservation.id and status='reserved';

    if found then
      v_released := v_released + 1;
      update public.payment_transactions
      set status='failed',
          provider_payload=coalesce(provider_payload,'{}'::jsonb)||
            jsonb_build_object('reason','payment_window_expired','expired_at',now()),
          updated_at=now()
      where order_id=v_reservation.order_id
        and store_id=v_reservation.store_id
        and status='pending';
    end if;
  end loop;

  update public.payment_transactions tx
  set status='failed',
      provider_payload=coalesce(tx.provider_payload,'{}'::jsonb)||
        jsonb_build_object('reason','payment_window_expired','expired_at',now()),
      updated_at=now()
  where tx.status='pending'
    and exists (
      select 1 from public.order_stock_reservations r
      where r.order_id=tx.order_id and r.store_id=tx.store_id
        and r.status='released' and r.settled_at >= now() - interval '1 hour'
    )
    and not exists (
      select 1 from public.order_stock_reservations r
      where r.order_id=tx.order_id and r.store_id=tx.store_id and r.status='reserved'
    );

  -- Do not fail an order until all its reservations have been processed.
  -- This remains correct when an order spans multiple worker batches.
  update public.orders o
  set payment_status='failed', updated_at=now()
  where o.payment_status in ('unpaid','pending')
    and exists (
      select 1 from public.order_stock_reservations r
      where r.order_id=o.id and r.store_id=o.store_id
        and r.status='released' and r.settled_at >= now() - interval '1 hour'
    )
    and not exists (
      select 1 from public.order_stock_reservations r
      where r.order_id=o.id and r.store_id=o.store_id and r.status='reserved'
    )
    and not exists (
      select 1 from public.payment_transactions tx
      where tx.order_id=o.id and tx.store_id=o.store_id and tx.status='succeeded'
    );

  return v_released;
end;
$$;

revoke all on function public.release_expired_order_stock_reservations(integer) from public,anon,authenticated;
grant execute on function public.release_expired_order_stock_reservations(integer) to service_role;
