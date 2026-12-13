-- Demo Store Management: isolated sales demos under an allow-listed platform owner.
-- This migration is intentionally separate from production deployment and must be reviewed before application.

create table if not exists public.demo_store_registry (
  store_id uuid primary key references public.stores(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  demo_user_id uuid references auth.users(id) on delete set null,
  status text not null default 'active' check (status in ('active','suspended','converted')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.demo_store_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Initial master operator: the existing verified merchant account selected by the owner.
insert into private.demo_store_admins(user_id)
values ((select u.id from auth.users u where lower(u.email) = lower('luxolog@ekhayatech.co.za') limit 1))
on conflict (user_id) do nothing;

revoke all on private.demo_store_admins from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_demo_store_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.demo_store_admins a
    where a.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_demo_store_admin() from public, anon;
grant execute on function private.is_demo_store_admin() to authenticated;

alter table public.demo_store_registry enable row level security;
revoke all on public.demo_store_registry from anon, public;
grant select on public.demo_store_registry to authenticated;
drop policy if exists "Demo administrators can view demo registry" on public.demo_store_registry;
create policy "Demo administrators can view demo registry"
on public.demo_store_registry for select to authenticated
using (private.is_demo_store_admin());

create or replace function public.create_demo_store(
  p_name text,
  p_slug text,
  p_description text default null,
  p_support_email text default null
)
returns public.stores
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_store public.stores%rowtype;
begin
  if v_uid is null or not private.is_demo_store_admin() then
    raise exception 'Not authorised to manage demo stores' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name,''))) < 2 or length(trim(p_name)) > 80 then
    raise exception 'Store name must be between 2 and 80 characters';
  end if;
  if p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(p_slug) < 3 or length(p_slug) > 50 then
    raise exception 'Store URL must use 3-50 lowercase letters, numbers and hyphens';
  end if;
  if exists (select 1 from public.stores where slug = lower(trim(p_slug))) then
    raise exception 'That store URL is already in use';
  end if;

  insert into public.stores(
    owner_user_id, name, slug, description, support_email,
    status, currency, country_code, timezone, settings
  ) values (
    v_uid, trim(p_name), lower(trim(p_slug)), nullif(trim(coalesce(p_description,'')),''),
    nullif(trim(coalesce(p_support_email,'')),''), 'draft', 'ZAR', 'ZA',
    'Africa/Johannesburg',
    jsonb_build_object('demo_store', true, 'demo_notice', 'Demonstration store. Not a live merchant account.')
  ) returning * into v_store;

  insert into public.demo_store_registry(store_id, created_by, status)
  values (v_store.id, v_uid, 'active');

  insert into public.audit_logs(store_id, actor_user_id, action, resource_type, resource_id, metadata)
  values (v_store.id, v_uid, 'demo_store_created', 'store', v_store.id::text,
          jsonb_build_object('slug', v_store.slug));

  return v_store;
end;
$$;
revoke all on function public.create_demo_store(text,text,text,text) from public, anon;
grant execute on function public.create_demo_store(text,text,text,text) to authenticated;

create or replace function public.set_demo_store_status(p_store_id uuid, p_status text)
returns public.demo_store_registry
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_demo public.demo_store_registry%rowtype;
begin
  if v_uid is null or not private.is_demo_store_admin() then
    raise exception 'Not authorised to manage demo stores' using errcode = '42501';
  end if;
  if p_status not in ('active','suspended') then
    raise exception 'Only active or suspended demo states are allowed';
  end if;

  select * into v_demo from public.demo_store_registry
  where store_id = p_store_id for update;
  if not found then raise exception 'Demo store not found'; end if;
  if v_demo.status = 'converted' then raise exception 'Converted stores cannot be managed as demos'; end if;

  update public.demo_store_registry set status = p_status, updated_at = now()
  where store_id = p_store_id returning * into v_demo;

  update public.stores
  set status = case when p_status = 'suspended' then 'suspended' else 'draft' end,
      updated_at = now()
  where id = p_store_id;

  insert into public.audit_logs(store_id, actor_user_id, action, resource_type, resource_id, metadata)
  values (p_store_id, v_uid, 'demo_store_' || p_status, 'store', p_store_id::text, '{}'::jsonb);

  return v_demo;
end;
$$;
revoke all on function public.set_demo_store_status(uuid,text) from public, anon;
grant execute on function public.set_demo_store_status(uuid,text) to authenticated;

create or replace function public.list_demo_stores()
returns table (
  store_id uuid,
  name text,
  slug text,
  store_status text,
  demo_status text,
  demo_user_id uuid,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not private.is_demo_store_admin() then
    raise exception 'Not authorised to view demo stores' using errcode = '42501';
  end if;
  return query
  select s.id, s.name, s.slug, s.status, d.status, d.demo_user_id, s.created_at
  from public.demo_store_registry d
  join public.stores s on s.id = d.store_id
  order by s.created_at desc;
end;
$$;
revoke all on function public.list_demo_stores() from public, anon;
grant execute on function public.list_demo_stores() to authenticated;

-- Seed the two owner-requested showcase stores. They remain unpublished drafts.
-- Only the pack sizes explicitly confirmed for Zipho are seeded below. Prices and stock
-- remain unconfirmed; Menos product/service records are intentionally not fabricated.
with seeded_stores as (
  insert into public.stores (
    owner_user_id, name, slug, description, status, currency, country_code,
    timezone, settings, storefront_theme_id, storefront_appearance
  )
  values
    (
      (select u.id from auth.users u where lower(u.email) = lower('luxolog@ekhayatech.co.za') limit 1),
      'Zipho''s Toilet Paper Supply',
      'ziphos-toilet-paper-supply',
      'Toilet paper and paper hygiene supplies for households, offices and bulk buyers. Pack sizes, stock and pricing are to be confirmed.',
      'draft', 'ZAR', 'ZA', 'Africa/Johannesburg',
      jsonb_build_object('demo_store', true, 'demo_notice', 'Demonstration store. Not a live merchant account.'),
      'retail',
      jsonb_build_object(
        'headline', 'Everyday paper essentials, supplied with care.',
        'accent', '#28765A',
        'background', '#F5F8F5',
        'text', '#1C3028'
      )
    ),
    (
      (select u.id from auth.users u where lower(u.email) = lower('luxolog@ekhayatech.co.za') limit 1),
      'Menos Detergents & Cleaning Services',
      'menos-detergents',
      'Detergent products and professional cleaning services for homes and businesses. Product catalogue and service details will be confirmed with the owners.',
      'draft', 'ZAR', 'ZA', 'Africa/Johannesburg',
      jsonb_build_object(
        'demo_store', true,
        'demo_notice', 'Demonstration store. Not a live merchant account.',
        'reference_site', 'https://www.menos.co.za/'
      ),
      'retail',
      jsonb_build_object(
        'headline', 'Detergents and cleaning services for a cleaner space.',
        'accent', '#2476A8',
        'background', '#F3F7FA',
        'text', '#1D2D3B'
      )
    )
  on conflict (slug) do nothing
  returning id, owner_user_id
)
insert into public.demo_store_registry (store_id, created_by, status, notes)
select s.id, s.owner_user_id, 'active', 'Owner-requested showcase store'
from public.stores s
where s.slug in ('ziphos-toilet-paper-supply', 'menos-detergents')
on conflict (store_id) do nothing;


-- Zipho's confirmed pack-size variants. Prices remain zero and products stay as drafts
-- until the merchant confirms pricing and stock.
insert into public.products (
  store_id, name, slug, description, product_type, status, category, price,
  track_inventory, inventory_quantity, metadata
)
select
  s.id,
  p.name,
  p.slug,
  p.description,
  'physical',
  'draft',
  '2-Ply Toilet Paper',
  0,
  false,
  0,
  jsonb_build_object('price_unconfirmed', true, 'stock_unconfirmed', true, 'pack_rolls', p.pack_rolls)
from public.stores s
cross join (values
  ('2-Ply Toilet Paper – 12 Rolls', '2-ply-toilet-paper-12-rolls', '12-roll pack of 2-ply toilet paper. Price and availability to be confirmed.', 12),
  ('2-Ply Toilet Paper – 24 Rolls', '2-ply-toilet-paper-24-rolls', '24-roll pack of 2-ply toilet paper. Price and availability to be confirmed.', 24),
  ('2-Ply Toilet Paper – 48 Rolls', '2-ply-toilet-paper-48-rolls', '48-roll pack of 2-ply toilet paper. Price and availability to be confirmed.', 48)
) as p(name, slug, description, pack_rolls)
where s.slug = 'ziphos-toilet-paper-supply'
on conflict (store_id, slug) do nothing;
