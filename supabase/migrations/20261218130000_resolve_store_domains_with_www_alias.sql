-- Resolve apex and www hostnames to the same verified merchant domain.
-- Keep resolution database-backed and require the merchant store to be published.
create or replace function public.resolve_store_domain(p_domain text)
returns text
language sql
stable
security definer
set search_path=public
as $$
  with normalized as (
    select lower(trim(regexp_replace(coalesce(p_domain, ''), '\\.$', ''))) as hostname
  ),
  candidates as (
    select hostname from normalized
    union
    select regexp_replace(hostname, '^www\\.', '') from normalized
    union
    select 'www.' || hostname from normalized where hostname !~ '^www\\.'
  )
  select s.slug
  from public.store_domains d
  join public.stores s on s.id = d.store_id
  where lower(d.domain) in (select hostname from candidates)
    and d.verification_status in ('verified', 'active')
    and s.status = 'published'
  order by d.is_primary desc, d.updated_at desc
  limit 1;
$$;

revoke all on function public.resolve_store_domain(text) from public, authenticated;
grant execute on function public.resolve_store_domain(text) to anon;
