-- Users may edit only their own display details, never their platform role.
REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.profiles FROM authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, phone) ON TABLE public.profiles TO authenticated;

-- Ensure the public shipping view observes the caller's underlying RLS permissions.
ALTER VIEW public.storefront_shipping_settings SET (security_invoker = true);
