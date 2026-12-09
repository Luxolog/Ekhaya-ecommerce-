drop policy if exists "Managers can manage product images" on public.product_images;
create policy "Managers can manage unlocked product images"
on public.product_images
for all
to authenticated
using (
  private.is_store_manager(store_id)
  and exists (
    select 1
    from public.products p
    where p.id = product_id
      and p.store_id = product_images.store_id
      and coalesce(p.metadata ->> 'plan_locked', 'false') <> 'true'
  )
)
with check (
  private.is_store_manager(store_id)
  and exists (
    select 1
    from public.products p
    where p.id = product_id
      and p.store_id = product_images.store_id
      and coalesce(p.metadata ->> 'plan_locked', 'false') <> 'true'
  )
);
