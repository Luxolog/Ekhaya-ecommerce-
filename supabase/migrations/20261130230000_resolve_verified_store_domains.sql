create or replace function public.resolve_store_domain(p_domain text)
returns text
language sql
stable
security definer
set search_path=public
as $$
  select s.slug
  from public.store_domains d
  join public.stores s on s.id=d.store_id
  where d.domain=lower(trim(p_domain))
    and d.verification_status in ('verified','active')
    and s.status='published'
  limit 1;
$$;
revoke all on function public.resolve_store_domain(text) from public,authenticated;
grant execute on function public.resolve_store_domain(text) to anon;
