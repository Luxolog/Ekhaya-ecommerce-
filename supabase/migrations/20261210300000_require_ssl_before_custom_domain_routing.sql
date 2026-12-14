-- A DNS ownership proof is not sufficient to route a custom domain.
-- A domain must be explicitly activated after Vercel attachment and TLS issuance.
alter table public.store_domains
  drop constraint if exists store_domains_verification_status_check;

alter table public.store_domains
  add constraint store_domains_verification_status_check
  check (verification_status in ('pending','verified','active','failed'));

create or replace function public.resolve_store_domain(p_domain text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select s.slug
  from public.store_domains d
  join public.stores s on s.id = d.store_id
  where d.domain = lower(trim(p_domain))
    and d.verification_status = 'active'
    and d.ssl_status = 'active'
    and s.status = 'published'
  limit 1;
$$;

revoke all on function public.resolve_store_domain(text) from public, authenticated;
grant execute on function public.resolve_store_domain(text) to anon;

comment on function public.resolve_store_domain(text) is
  'Resolves only published stores whose custom domain is ownership-verified, explicitly activated and has active SSL. DNS verification alone never routes traffic.';
