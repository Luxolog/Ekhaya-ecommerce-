-- Align existing store domain status constraints with the domain onboarding workflow.
alter table public.store_domains drop constraint if exists store_domains_verification_status_check;
alter table public.store_domains add constraint store_domains_verification_status_check
  check (verification_status in ('pending','verified','active','failed'));
alter table public.store_domains add column if not exists ssl_status text not null default 'pending';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'store_domains_ssl_status_check') then
    alter table public.store_domains add constraint store_domains_ssl_status_check
      check (ssl_status in ('pending','active','failed'));
  end if;
end $$;
