-- Minimal isolated Supabase Auth-compatible schema for Elevate account migration testing.
create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
end
$$;

-- Supabase grants authenticated users access to auth.uid() for RLS checks.
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
