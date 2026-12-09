REVOKE ALL PRIVILEGES ON TABLE
  public.audit_logs,
  public.customers,
  public.invoices,
  public.notification_queue,
  public.order_items,
  public.order_status_history,
  public.orders,
  public.payment_transactions,
  public.store_domains,
  public.store_email_provisioning,
  public.store_members,
  public.store_subscriptions,
  public.store_usage_monthly
FROM anon;

-- Payment-provider connection metadata may be displayed by the storefront,
-- but anonymous visitors must never be able to modify it.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.payment_provider_connections
FROM anon;
GRANT SELECT ON TABLE public.payment_provider_connections TO anon;

