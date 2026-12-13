INSERT INTO public.orders (payment_status, grand_total, currency) VALUES
  ('paid', 125.50, 'ZAR'),
  ('paid', 50.00, 'USD'),
  ('pending', 99.00, 'ZAR'),
  ('failed', 20.00, 'ZAR');

DO $$
DECLARE
  result jsonb;
  order_data jsonb;
BEGIN
  SELECT public.owner_portal_revenue_summary() INTO result;
  order_data := result->'orders';
  IF (order_data->>'total')::int <> 4 THEN
    RAISE EXCEPTION 'Expected 4 total orders, got %', order_data->>'total';
  END IF;
  IF (order_data->>'paid')::int <> 2 THEN
    RAISE EXCEPTION 'Expected 2 paid orders, got %', order_data->>'paid';
  END IF;
  IF (order_data->>'pending')::int <> 1 OR (order_data->>'failed')::int <> 1 THEN
    RAISE EXCEPTION 'Pending/failed counts are incorrect: %', order_data;
  END IF;
  IF (order_data->>'confirmedRevenueZar')::numeric <> 125.50 THEN
    RAISE EXCEPTION 'Expected ZAR revenue 125.50 (USD excluded), got %', order_data->>'confirmedRevenueZar';
  END IF;
END $$;

SET ROLE service_role;
SELECT public.owner_portal_revenue_summary();
RESET ROLE;
