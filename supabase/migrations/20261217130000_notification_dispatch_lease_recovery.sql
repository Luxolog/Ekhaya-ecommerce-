-- Recover dispatcher crashes without automatically resending messages whose SMTP outcome is unknown.
alter table public.notification_queue
  add column if not exists processing_started_at timestamptz;

create index if not exists notification_queue_processing_lease_idx
  on public.notification_queue(processing_started_at)
  where status = 'processing';

-- A stale processing row may already have been accepted by SMTP. Mark it failed
-- for operator review instead of blindly re-queueing and risking duplicate email.
update public.notification_queue
set status = 'failed',
    last_error = coalesce(last_error, 'Dispatcher lease expired. SMTP delivery outcome is uncertain; verify delivery before retrying.'),
    processing_started_at = null
where status = 'processing'
  and processing_started_at < now() - interval '15 minutes';
