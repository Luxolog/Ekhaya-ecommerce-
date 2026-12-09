-- The current checkout uses place_storefront_order. Retire the unused legacy RPC
-- so customers cannot bypass the current shipping/order path through an old endpoint.
revoke all on function public.create_storefront_order(text,jsonb,jsonb,jsonb,jsonb,text) from public, anon, authenticated;

