CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$ BEGIN
  CREATE ROLE anon NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE ROLE authenticated NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text UNIQUE,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_app_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

CREATE TABLE public.stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  support_email text,
  status text NOT NULL DEFAULT 'draft',
  currency text NOT NULL DEFAULT 'ZAR',
  country_code text NOT NULL DEFAULT 'ZA',
  timezone text NOT NULL DEFAULT 'Africa/Johannesburg',
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  storefront_theme_id text,
  storefront_appearance jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  product_type text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  category text,
  price numeric NOT NULL DEFAULT 0,
  track_inventory boolean NOT NULL DEFAULT false,
  inventory_quantity integer NOT NULL DEFAULT 0,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(store_id, slug)
);
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id uuid REFERENCES public.stores(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.store_members (
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  invited_by uuid REFERENCES auth.users(id),
  PRIMARY KEY(store_id, user_id)
);
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.store_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code text NOT NULL,
  status text NOT NULL,
  billing_provider text
);
GRANT USAGE ON SCHEMA public, auth, private TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA private TO service_role;
CREATE TABLE public.plans (
  code text PRIMARY KEY,
  max_stores integer NOT NULL CHECK (max_stores > 0)
);
ALTER TABLE public.store_subscriptions ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
INSERT INTO public.plans(code,max_stores) VALUES ('starter',1);
UPDATE public.store_subscriptions SET plan_code='starter', status='active';

INSERT INTO auth.users(id,email,email_confirmed_at,raw_app_meta_data)
VALUES ('11111111-1111-4111-8111-111111111111','luxolog@ekhayatech.co.za',now(),'{}'::jsonb);
INSERT INTO public.store_subscriptions(user_id,plan_code,status,billing_provider)
VALUES ('11111111-1111-4111-8111-111111111111','starter','active','test');
