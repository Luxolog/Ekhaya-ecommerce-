create table if not exists public.platform_admin_support_audit (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  store_id uuid not null references public.stores(id) on delete restrict,
  reason text not null check (char_length(trim(reason)) between 10 and 500),
  access_type text not null check (access_type in ('store_overview')),
  created_at timestamptz not null default now()
);

create index if not exists platform_admin_support_audit_store_created_idx
  on public.platform_admin_support_audit (store_id, created_at desc);
create index if not exists platform_admin_support_audit_actor_created_idx
  on public.platform_admin_support_audit (actor_user_id, created_at desc);

alter table public.platform_admin_support_audit enable row level security;
revoke all on public.platform_admin_support_audit from public, anon, authenticated;

-- Audit events are append-only; only the database function owner may write them.
drop policy if exists platform_admin_support_audit_admin_read on public.platform_admin_support_audit;
create policy platform_admin_support_audit_admin_read
  on public.platform_admin_support_audit
  for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.platform_role = 'admin'
  ));
grant select on public.platform_admin_support_audit to authenticated;

create or replace function public.get_platform_admin_store_support(
  p_store_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
  actor uuid := auth.uid();
  reason_text text := trim(coalesce(p_reason, ''));
begin
  if actor is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = actor and p.platform_role = 'admin'
  ) then
    raise exception 'Platform administrator access required' using errcode = '42501';
  end if;

  if char_length(reason_text) < 10 or char_length(reason_text) > 500 then
    raise exception 'Enter a support reason between 10 and 500 characters' using errcode = '22023';
  end if;

  select jsonb_build_object(
    'id', s.id,
    'name', s.name,
    'slug', s.slug,
    'status', s.status,
    'owner_user_id', s.owner_user_id,
    'created_at', s.created_at
  )
  into result
  from public.stores s
  where s.id = p_store_id;

  if result is null then
    raise exception 'Store not found' using errcode = 'P0002';
  end if;

  insert into public.platform_admin_support_audit(actor_user_id, store_id, reason, access_type)
  values (actor, p_store_id, reason_text, 'store_overview');

  return result;
end;
$$;

revoke all on function public.get_platform_admin_store_support(uuid, text) from public, anon;
grant execute on function public.get_platform_admin_store_support(uuid, text) to authenticated;

-- Prevent callers from changing the function's owner to a less-privileged role.
alter function public.get_platform_admin_store_support(uuid, text) owner to postgres;

comment on table public.platform_admin_support_audit is
  'Immutable-by-policy audit trail for privileged platform owner store support access.';
comment on function public.get_platform_admin_store_support(uuid, text) is
  'Returns limited store overview only to platform admins and records required support reason before returning data.';
