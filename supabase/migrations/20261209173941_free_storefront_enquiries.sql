-- Free-plan storefront enquiries are separate from paid orders.
create table public.store_enquiries (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  customer_email text not null,
  customer_name text not null,
  customer_phone text,
  message text,
  items jsonb not null default '[]'::jsonb,
  status text not null default 'new'
    check (status in ('new','contacted','quoted','accepted','declined','converted','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50)
);
create index store_enquiries_store_created_idx on public.store_enquiries(store_id, created_at desc);
create index store_enquiries_store_status_idx on public.store_enquiries(store_id, status, created_at desc);
create trigger set_updated_at before update on public.store_enquiries
for each row execute function public.set_updated_at();
alter table public.store_enquiries enable row level security;
create policy "Store managers can read enquiries" on public.store_enquiries
for select to authenticated using (private.is_store_manager(store_id));
create policy "Store managers can update enquiries" on public.store_enquiries
for update to authenticated using (private.is_store_manager(store_id))
with check (private.is_store_manager(store_id));
revoke all on public.store_enquiries from anon, public;
revoke update on public.store_enquiries from authenticated;
grant select on public.store_enquiries to authenticated;
grant update (status) on public.store_enquiries to authenticated;

create or replace function public.submit_storefront_enquiry(
  p_store_slug text, p_customer jsonb, p_items jsonb, p_message text default null
) returns table(enquiry_id uuid)
language plpgsql security definer set search_path = ''
as $$
declare
  v_store public.stores%rowtype;
  v_customer_id uuid;
  v_email text;
  v_name text;
  v_phone text;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_items jsonb := '[]'::jsonb;
  v_enquiry_id uuid;
  v_plan_code text;
begin
  if coalesce(length(trim(p_store_slug)),0) not between 1 and 100
    or p_store_slug !~ '^[a-z0-9-]+$'
    or jsonb_typeof(p_customer) <> 'object'
    or jsonb_typeof(p_items) <> 'array'
    or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'Invalid enquiry details.';
  end if;
  v_email := lower(trim(coalesce(p_customer->>'email','')));
  v_name := trim(concat_ws(' ', nullif(trim(p_customer->>'first_name'),''), nullif(trim(p_customer->>'last_name'),'')));
  v_phone := nullif(trim(p_customer->>'phone'),'');
  if v_email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
    or length(v_email) > 254 or v_name = '' or length(v_name) > 161
    or (v_phone is not null and length(v_phone) > 40) then
    raise exception 'Enter a valid name and email address.';
  end if;
  select * into v_store from public.stores where slug = p_store_slug and status = 'published' limit 1;
  if not found then raise exception 'This storefront is not available.'; end if;

  -- Eligibility is derived from the store owner's active subscription, never from client input.
  select ss.plan_code into v_plan_code
  from public.store_subscriptions ss
  join public.plans p on p.code = ss.plan_code and p.is_active
  where ss.user_id = v_store.owner_user_id
    and ss.status in ('active','trialing')
  order by ss.created_at desc
  limit 1;
  if v_plan_code is distinct from 'free' then
    raise exception 'This storefront is not eligible for Free-plan enquiries.';
  end if;

  insert into public.customers(store_id,email,first_name,last_name,phone)
  values (v_store.id,v_email,nullif(trim(p_customer->>'first_name'),''),
    nullif(trim(p_customer->>'last_name'),''),v_phone)
  on conflict (store_id,email) do update
    set first_name = coalesce(excluded.first_name, public.customers.first_name),
        last_name = coalesce(excluded.last_name, public.customers.last_name),
        phone = coalesce(excluded.phone, public.customers.phone),
        updated_at = now()
  returning id into v_customer_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'product_id','') !~* '^[0-9a-f-]{36}$'
      or coalesce(v_item->>'quantity','') !~ '^[0-9]{1,2}$' then
      raise exception 'A product or quantity in your enquiry is invalid.';
    end if;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty < 1 or v_qty > 99 then raise exception 'A product quantity is invalid.'; end if;
    select * into v_product from public.products
      where id = (v_item->>'product_id')::uuid and store_id = v_store.id and status = 'published';
    if not found then raise exception 'A product in your enquiry is no longer available.'; end if;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'product_id',v_product.id,'name',v_product.name,'quantity',v_qty,
      'unit_price',v_product.price,'line_total',round(v_product.price * v_qty,2)
    ));
  end loop;

  insert into public.store_enquiries(store_id,customer_id,customer_email,customer_name,customer_phone,message,items)
  values (v_store.id,v_customer_id,v_email,v_name,v_phone,nullif(left(trim(coalesce(p_message,'')),1000),''),v_items)
  returning id into v_enquiry_id;
  return query select v_enquiry_id;
end;
$$;
revoke all on function public.submit_storefront_enquiry(text,jsonb,jsonb,text) from public;
grant execute on function public.submit_storefront_enquiry(text,jsonb,jsonb,text) to anon, authenticated;

