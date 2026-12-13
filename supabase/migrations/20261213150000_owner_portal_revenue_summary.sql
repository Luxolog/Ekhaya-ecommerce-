CREATE OR REPLACE FUNCTION public.owner_portal_revenue_summary()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $function$
  SELECT jsonb_build_object(
    'orders', jsonb_build_object(
      'total', count(*)::int,
      'paid', count(*) FILTER (WHERE payment_status = 'paid')::int,
      'pending', count(*) FILTER (WHERE payment_status = 'pending')::int,
      'failed', count(*) FILTER (WHERE payment_status = 'failed')::int,
      'confirmedRevenueZar', COALESCE(
        sum(grand_total) FILTER (WHERE payment_status = 'paid' AND currency = 'ZAR'),
        0
      )
    )
  )
  FROM public.orders;
$function$;

REVOKE ALL ON FUNCTION public.owner_portal_revenue_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owner_portal_revenue_summary() TO service_role;
