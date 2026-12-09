-- Recover notification jobs abandoned while processing (for example, worker termination).
-- SMTP is at-least-once: a crash after remote acceptance but before recording "sent"
-- can still result in a duplicate delivery; this lease prevents permanent queue stranding.
alter table public.notification_queue
  add column if not exists processing_started_at timestamptz;

create index if not exists notification_queue_stale_processing_idx
  on public.notification_queue(processing_started_at)
  where status = 'processing';

