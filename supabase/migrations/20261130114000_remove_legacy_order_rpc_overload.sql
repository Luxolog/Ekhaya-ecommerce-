-- Keep one unambiguous checkout RPC signature after delivery address support.
drop function if exists public.place_storefront_order(text,jsonb,jsonb,text);
