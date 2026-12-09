create or replace function public.get_storefront_order_confirmation(
  p_store_slug text,
  p_order_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  select o.* into v_order
  from public.orders o
  join public.stores s on s.id = o.store_id
  where o.id = p_order_id
    and s.slug = p_store_slug
    and s.status = 'published'
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'order_number', v_order.order_number,
    'grand_total', v_order.grand_total,
    'currency', v_order.currency,
    'payment_status', v_order.payment_status,
    'status', v_order.status
  );
end;
$$;

revoke all on function public.get_storefront_order_confirmation(text, uuid) from public;
grant execute on function public.get_storefront_order_confirmation(text, uuid) to anon, authenticated;
