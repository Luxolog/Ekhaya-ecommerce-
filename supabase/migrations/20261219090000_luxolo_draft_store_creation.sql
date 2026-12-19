-- Create a new unpublished merchant store and save the approved Luxolo blueprint atomically.
-- This does not publish the storefront or create products with unconfirmed prices.
create or replace function public.create_luxolo_draft_store(
  p_store_name text,
  p_store_slug text,
  p_store_description text,
  p_blueprint jsonb
)
returns public.stores
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  selected_plan public.plans%rowtype;
  created_store public.stores%rowtype;
  store_count integer;
  theme_id text;
begin
  if uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_blueprint is null or pg_column_size(p_blueprint) > 30000
     or jsonb_typeof(p_blueprint) <> 'object'
     or not (p_blueprint ? 'businessName')
     or not (p_blueprint ? 'businessDescription')
     or not (p_blueprint ? 'homepageHeadline')
     or not (p_blueprint ? 'homepageIntro')
     or not (p_blueprint ? 'themeRecommendation')
     or not (p_blueprint ? 'primaryColor')
     or not (p_blueprint ? 'categories')
     or not (p_blueprint ? 'pages')
     or not (p_blueprint ? 'productDrafts')
     or not (p_blueprint ? 'merchantQuestions') then
    raise exception 'Invalid Luxolo store blueprint' using errcode = '22023';
  end if;

  if jsonb_typeof(p_blueprint->'categories') <> 'array'
     or jsonb_typeof(p_blueprint->'pages') <> 'array'
     or jsonb_typeof(p_blueprint->'productDrafts') <> 'array'
     or jsonb_typeof(p_blueprint->'merchantQuestions') <> 'array'
     or jsonb_array_length(p_blueprint->'categories') > 8
     or jsonb_array_length(p_blueprint->'pages') > 6
     or jsonb_array_length(p_blueprint->'productDrafts') > 5
     or jsonb_array_length(p_blueprint->'merchantQuestions') > 10 then
    raise exception 'Blueprint lists exceed allowed limits' using errcode = '22023';
  end if;

  theme_id := p_blueprint->>'themeRecommendation';
  if theme_id not in ('minimal','retail','luxury','boutique','beauty','driving','insurance','household') then
    raise exception 'Unsupported storefront theme' using errcode = '22023';
  end if;

  if trim(coalesce(p_store_name,'')) = '' or trim(coalesce(p_store_slug,'')) !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Store name or URL slug is invalid' using errcode = '22023';
  end if;

  select p.* into selected_plan
  from public.store_subscriptions ss
  join public.plans p on p.code = ss.plan_code
  where ss.user_id = uid and ss.status in ('active','trialing')
  order by ss.created_at desc
  limit 1;

  if not found then
    raise exception 'An active subscription is required before creating a store' using errcode = 'P0001';
  end if;

  select count(*) into store_count
  from public.stores s
  where s.owner_user_id = uid and s.status <> 'archived';

  if store_count >= selected_plan.max_stores then
    raise exception 'Your current plan store limit has been reached' using errcode = 'P0001';
  end if;

  insert into public.stores(owner_user_id,name,slug,description,settings,storefront_theme_id,storefront_appearance)
  values (
    uid,
    trim(p_store_name),
    lower(trim(p_store_slug)),
    left(trim(p_store_description),300),
    jsonb_build_object('luxolo_draft', p_blueprint, 'luxolo_draft_status', 'merchant_reviewed'),
    theme_id,
    jsonb_build_object('accent', p_blueprint->>'primaryColor')
  )
  returning * into created_store;

  return created_store;
end;
$$;

revoke all on function public.create_luxolo_draft_store(text,text,text,jsonb) from public, anon;
grant execute on function public.create_luxolo_draft_store(text,text,text,jsonb) to authenticated;
