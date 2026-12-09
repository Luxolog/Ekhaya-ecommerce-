create table if not exists public.store_smtp_settings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null unique references public.stores(id) on delete cascade,
  host text not null,
  port integer not null check (port between 1 and 65535),
  secure_mode text not null check (secure_mode in ('ssl','starttls','none')),
  username text not null,
  password_ciphertext text not null,
  password_iv text not null,
  password_auth_tag text not null,
  from_name text not null,
  from_email text not null,
  reply_to text,
  connection_status text not null default 'not_tested' check (connection_status in ('not_tested','verified','failed')),
  last_tested_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.store_smtp_settings enable row level security;
-- SMTP credentials are accessed only by authenticated server code using the Supabase secret key.
revoke all on public.store_smtp_settings from anon, authenticated, public;
create trigger set_updated_at_store_smtp_settings before update on public.store_smtp_settings
for each row execute function public.set_updated_at();

