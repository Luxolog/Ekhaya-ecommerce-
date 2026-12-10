create table if not exists public.owner_portal_api_nonces (
  nonce text primary key check (length(nonce) between 32 and 128),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists owner_portal_api_nonces_expires_at_idx
  on public.owner_portal_api_nonces(expires_at);

alter table public.owner_portal_api_nonces enable row level security;
revoke all on public.owner_portal_api_nonces from public, anon, authenticated;
grant all on public.owner_portal_api_nonces to service_role;

drop policy if exists "deny browser access to owner portal api nonces" on public.owner_portal_api_nonces;
create policy "deny browser access to owner portal api nonces"
on public.owner_portal_api_nonces for all
to anon, authenticated
using (false)
with check (false);
