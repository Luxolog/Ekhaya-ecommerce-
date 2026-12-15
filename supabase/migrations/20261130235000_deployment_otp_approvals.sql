create table if not exists public.deployment_approvals (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null,
  approver_email text not null,
  project_slug text not null,
  target_environment text not null check (target_environment = 'production'),
  commit_sha text not null check (commit_sha ~ '^[0-9a-f]{7,40}$'),
  otp_hash text not null,
  status text not null default 'pending' check (status in ('pending','approved','expired','locked','delivery_failed')),
  attempts integer not null default 0 check (attempts >= 0),
  expires_at timestamptz not null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.deployment_approvals enable row level security;
revoke all on public.deployment_approvals from anon, authenticated, public;
create index if not exists deployment_approvals_owner_created_idx
  on public.deployment_approvals(created_by, created_at desc);
create index if not exists deployment_approvals_status_expiry_idx
  on public.deployment_approvals(status, expires_at);
comment on table public.deployment_approvals is
  'Server-only one-time approvals for a specific Ekhaya production project and commit. No client role access.';
