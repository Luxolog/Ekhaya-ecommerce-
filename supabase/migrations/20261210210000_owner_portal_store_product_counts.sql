-- Server-only aggregate view prevents the owner API from fetching every product row.
create or replace view public.owner_portal_store_product_counts
with (security_invoker = true)
as
select store_id, count(*)::integer as product_count
from public.products
group by store_id;

revoke all on public.owner_portal_store_product_counts from public, anon, authenticated;
grant select on public.owner_portal_store_product_counts to service_role;
