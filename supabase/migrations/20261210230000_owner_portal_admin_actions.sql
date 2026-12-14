-- Durable server-only audit trail for controlled Owner Portal actions.
create table if not exists public.owner_portal_admin_actions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  actor_user_id uuid not null,
  action text not null check (action in (
    'merchant.suspend',
    'merchant.reactivate',
    'store.unpublish',
    'store.restore'
  )),
  target_type text not null check (target_type in ('merchant', 'store')),
  target_id uuid not null,
  reason text not null check (length(trim(reason)) between 10 and 1000),
  previous_state jsonb not null default '{}'::jsonb,
  new_state jsonb not null default '{}'::jsonb,
  outcome text not null default 'pending' check (outcome in ('pending', 'success', 'failed')),
  error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists owner_portal_admin_actions_target_idx
  on public.owner_portal_admin_actions(target_type, target_id, created_at desc);
create index if not exists owner_portal_admin_actions_actor_idx
  on public.owner_portal_admin_actions(actor_user_id, created_at desc);

alter table public.owner_portal_admin_actions enable row level security;
revoke all on public.owner_portal_admin_actions from public, anon, authenticated;
grant select, insert, update on public.owner_portal_admin_actions to service_role;

drop policy if exists "deny browser access to owner portal admin actions" on public.owner_portal_admin_actions;
create policy "deny browser access to owner portal admin actions"
on public.owner_portal_admin_actions for all
to anon, authenticated
using (false)
with check (false);
