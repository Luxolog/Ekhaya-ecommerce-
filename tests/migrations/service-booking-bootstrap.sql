create extension if not exists pgcrypto;
create schema if not exists auth;
create or replace function auth.uid() returns uuid
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

do $$ begin
  create role anon nologin;
exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated nologin;
exception when duplicate_object then null; end $$;

create table public.stores (
  id uuid primary key,
  owner_user_id uuid not null,
  name text not null,
  slug text not null unique,
  timezone text not null default 'Africa/Johannesburg',
  status text not null,
  settings jsonb not null default '{}'::jsonb
);
create table public.products (
  id uuid primary key,
  store_id uuid not null references public.stores(id),
  name text not null,
  product_type text not null,
  status text not null,
  metadata jsonb not null default '{}'::jsonb
);
create or replace function public.is_store_manager(target_store_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.stores s where s.id=target_store_id and s.owner_user_id=auth.uid());
$$;
