-- The current checkout uses place_storefront_order. Retire the unused legacy RPC
-- so customers cannot bypass the current shipping/order path through an old endpoint.
-- Some initialized projects never created this legacy overload; keep the migration safe there.
do $$
begin
  if to_regprocedure('public.create_storefront_order(text,jsonb,jsonb,jsonb,jsonb,text)') is not null then
    execute 'revoke all on function public.create_storefront_order(text,jsonb,jsonb,jsonb,jsonb,text) from public, anon, authenticated';
  end if;
end
$$;
