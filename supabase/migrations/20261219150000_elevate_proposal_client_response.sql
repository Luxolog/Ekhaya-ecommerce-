alter table public.elevate_proposals
  add column if not exists response_message text not null default '',
  add column if not exists responded_at timestamptz;
