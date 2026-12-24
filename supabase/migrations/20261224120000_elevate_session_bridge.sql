-- Single-use, short-lived Elevate session handoff. Stores only a hash of opaque code.
create table if not exists public.elevate_session_bridge (
  code_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.elevate_session_bridge enable row level security;
revoke all on public.elevate_session_bridge from anon, authenticated;
grant all on public.elevate_session_bridge to service_role;
create index if not exists elevate_session_bridge_expiry_idx on public.elevate_session_bridge(expires_at);
