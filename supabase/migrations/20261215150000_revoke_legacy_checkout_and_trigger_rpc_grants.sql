-- Retire the pre-v2 checkout RPC. Current storefront checkout calls
-- place_storefront_order_v2, which applies payment-method and fulfilment rules,
-- creates order-item reservations, and uses the hardened payment lifecycle.
-- The legacy RPC directly decrements stock and bypasses those safeguards.
revoke all on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb)
  from public, anon, authenticated;

-- Trigger functions are invoked by their attached triggers; callers do not
-- need direct EXECUTE permission on these functions.
revoke all on function public.set_updated_at()
  from public, anon, authenticated;
revoke all on function public.touch_elevate_conversion_updated_at()
  from public, anon, authenticated;
