-- Retire pre-v2 checkout RPC and tighten direct access to trigger helpers.
-- The migration is conditional because isolated payment tests bootstrap only the
-- checkout-related schema, while the full release replay includes every helper.
do $$
begin
  if to_regprocedure('public.place_storefront_order(text,jsonb,jsonb,text,jsonb)') is not null then
    execute 'revoke all on function public.place_storefront_order(text,jsonb,jsonb,text,jsonb) from public, anon, authenticated';
  end if;

  if to_regprocedure('public.set_updated_at()') is not null then
    execute 'revoke all on function public.set_updated_at() from public, anon, authenticated';
  end if;

  if to_regprocedure('public.touch_elevate_conversion_updated_at()') is not null then
    execute 'revoke all on function public.touch_elevate_conversion_updated_at() from public, anon, authenticated';
  end if;
end
$$;
