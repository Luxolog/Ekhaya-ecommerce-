create table if not exists public.store_google_integrations (
store_id uuid not null references public.stores(id) on delete cascade,
provider text not null check(provider in ('google','business_profile','search_console','merchant_center')),
google_email text, external_account_id text, access_token_ciphertext text, refresh_token_ciphertext text,
token_expires_at timestamptz, scopes text[] not null default '{}',
connection_status text not null default 'connected' check(connection_status in ('connected','needs_reauth','disconnected','error')),
last_error text, connected_by uuid references auth.users(id) on delete set null, connected_at timestamptz,
updated_at timestamptz not null default now(), primary key(store_id,provider));
alter table public.store_google_integrations enable row level security;
revoke all on public.store_google_integrations from anon,authenticated;
grant select on public.store_google_integrations to authenticated;
drop policy if exists "Store owner views Google status" on public.store_google_integrations;
create policy "Store owner views Google status" on public.store_google_integrations for select to authenticated
using (exists(select 1 from public.stores s where s.id=store_id and s.owner_user_id=(select auth.uid())));
