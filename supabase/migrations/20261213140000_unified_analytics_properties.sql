create table if not exists public.analytics_properties (
  id uuid primary key default gen_random_uuid(),
  public_key uuid not null unique default gen_random_uuid(),
  property_kind text not null check (property_kind in ('ekhaya_site','hub_store','elevate_business','elevate_prospect')),
  display_name text not null check (char_length(display_name) between 1 and 160),
  canonical_url text not null check (char_length(canonical_url) <= 2048),
  merchant_id uuid,
  store_id uuid,
  owner_user_id uuid,
  tracking_status text not null default 'not_installed'
    check (tracking_status in ('not_installed','pending_consent','active','paused','revoked')),
  verification_token text,
  verification_expires_at timestamptz,
  verified_at timestamptz,
  consent_required boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((property_kind = 'hub_store' and store_id is not null) or property_kind <> 'hub_store')
);

create index if not exists analytics_properties_store_idx on public.analytics_properties(store_id);
create index if not exists analytics_properties_merchant_idx on public.analytics_properties(merchant_id);
create index if not exists analytics_properties_owner_idx on public.analytics_properties(owner_user_id);
create unique index if not exists analytics_properties_store_unique
  on public.analytics_properties(store_id) where store_id is not null;

-- Hub owns store identity and custom domains. Keep one analytics property per store.
create or replace function public.sync_hub_store_analytics_property(p_store_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_store record;
  v_domain text;
  v_url text;
begin
  select id, name, slug, owner_user_id
    into v_store
    from public.stores
   where id = p_store_id;

  if not found then
    update public.analytics_properties
       set tracking_status = 'revoked', updated_at = now()
     where store_id = p_store_id and property_kind = 'hub_store';
    return;
  end if;

  select lower(domain)
    into v_domain
    from public.store_domains
   where store_id = p_store_id
     and is_primary = true
     and verification_status = 'verified'
     and verified_at is not null
   order by updated_at desc
   limit 1;

  v_url := case
    when v_domain is not null then 'https://' || v_domain
    else 'https://hub.ekhayatech.co.za/s/' || v_store.slug
  end;

  insert into public.analytics_properties(
    property_kind, display_name, canonical_url, merchant_id, store_id,
    owner_user_id, tracking_status, consent_required
  ) values (
    'hub_store', coalesce(v_store.name, 'Hub store'), v_url, v_store.owner_user_id,
    v_store.id, v_store.owner_user_id, 'pending_consent', true
  )
  on conflict (store_id) where store_id is not null
  do update set
    display_name = excluded.display_name,
    canonical_url = excluded.canonical_url,
    merchant_id = excluded.merchant_id,
    owner_user_id = excluded.owner_user_id,
    updated_at = now();
end;
$fn$;

revoke all on function public.sync_hub_store_analytics_property(uuid) from public, anon, authenticated;
grant execute on function public.sync_hub_store_analytics_property(uuid) to service_role;

create or replace function public.sync_hub_store_analytics_property_from_store()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $trigger$
begin
  if tg_op = 'DELETE' then
    perform public.sync_hub_store_analytics_property(old.id);
    return old;
  end if;
  perform public.sync_hub_store_analytics_property(new.id);
  return new;
end;
$trigger$;

create or replace function public.sync_hub_store_analytics_property_from_domain()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $trigger$
begin
  if tg_op = 'DELETE' then
    perform public.sync_hub_store_analytics_property(old.store_id);
    return old;
  end if;
  perform public.sync_hub_store_analytics_property(new.store_id);
  if tg_op = 'UPDATE' and old.store_id is distinct from new.store_id then
    perform public.sync_hub_store_analytics_property(old.store_id);
  end if;
  return new;
end;
$trigger$;

revoke all on function public.sync_hub_store_analytics_property_from_store() from public, anon, authenticated;
revoke all on function public.sync_hub_store_analytics_property_from_domain() from public, anon, authenticated;

drop trigger if exists sync_hub_store_analytics_property on public.stores;
create trigger sync_hub_store_analytics_property
  after insert or update of name, slug, owner_user_id or delete on public.stores
  for each row execute function public.sync_hub_store_analytics_property_from_store();

drop trigger if exists sync_hub_store_analytics_property_domain on public.store_domains;
create trigger sync_hub_store_analytics_property_domain
  after insert or update of domain, verification_status, verified_at, is_primary or delete on public.store_domains
  for each row execute function public.sync_hub_store_analytics_property_from_domain();

do $backfill$
declare
  v_store record;
begin
  for v_store in select id from public.stores loop
    perform public.sync_hub_store_analytics_property(v_store.id);
  end loop;
end;
$backfill$;

alter table public.analytics_properties enable row level security;
revoke all on public.analytics_properties from anon, authenticated;
grant all on public.analytics_properties to service_role;

alter table public.website_analytics_events
  add column if not exists property_id uuid references public.analytics_properties(id) on delete cascade,
  add column if not exists device_class text check (device_class is null or device_class in ('mobile','desktop','tablet','unknown')),
  add column if not exists page_title text check (page_title is null or char_length(page_title) <= 200);

create index if not exists website_analytics_property_created_idx
  on public.website_analytics_events(property_id, created_at desc);
create index if not exists website_analytics_property_visitor_idx
  on public.website_analytics_events(property_id, visitor_id, created_at desc);
create table if not exists public.analytics_property_rate_limits (
  property_id uuid primary key references public.analytics_properties(id) on delete cascade,
  window_started_at timestamptz not null,
  event_count integer not null default 0 check (event_count >= 0)
);
alter table public.analytics_property_rate_limits enable row level security;
revoke all on public.analytics_property_rate_limits from anon, authenticated;
grant all on public.analytics_property_rate_limits to service_role;


create or replace function public.is_elevate_prospect_domain_verified(
  p_owner_user_id uuid,
  p_domain text
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $verify$
  select exists (
    select 1
      from public.analytics_properties p
     where p.property_kind = 'elevate_prospect'
       and p.owner_user_id = p_owner_user_id
       and p.verified_at is not null
       and p.tracking_status in ('pending_consent','active','paused')
       and regexp_replace(lower(split_part(p.canonical_url, '/', 3)), '^www\.', '') =
           regexp_replace(lower(p_domain), '^www\.', '')
  );
$verify$;

revoke all on function public.is_elevate_prospect_domain_verified(uuid,text) from public, anon, authenticated;
grant execute on function public.is_elevate_prospect_domain_verified(uuid,text) to service_role;

create or replace function public.record_property_analytics_event(p_event jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $event$
declare
  v_property public.analytics_properties%rowtype;
  v_event_id uuid;
  v_visitor_id uuid;
  v_session_id uuid;
  v_event_type text;
  v_page_path text;
  v_origin text;
  v_expected_origin text;
  v_expected_path text;
  v_rate_count integer;
  v_minute timestamptz;
begin
  if jsonb_typeof(p_event) <> 'object' then raise exception 'invalid event'; end if;
  if coalesce(p_event->>'consent_granted','false') <> 'true' then
    raise exception 'analytics consent required';
  end if;

  begin
    v_event_id := (p_event->>'event_id')::uuid;
    v_visitor_id := (p_event->>'visitor_id')::uuid;
    v_session_id := (p_event->>'session_id')::uuid;
  exception when others then
    raise exception 'invalid event identifiers';
  end;

  select *
    into v_property
    from public.analytics_properties
   where public_key = (p_event->>'property_key')::uuid
     and tracking_status in ('pending_consent','active')
     and consent_required = true;
  if not found then raise exception 'analytics property unavailable'; end if;

  v_origin := lower(left(coalesce(p_event->>'origin',''),512));
  v_expected_origin := lower(substring(v_property.canonical_url from '^[A-Za-z][A-Za-z0-9+.-]*://[^/]+'));
  if v_expected_origin is null or v_origin is distinct from v_expected_origin then
    raise exception 'analytics origin mismatch';
  end if;

  v_event_type := p_event->>'event_type';
  if v_event_type is null or v_event_type not in ('page_view','service_click') then
    raise exception 'invalid event type';
  end if;

  v_page_path := left(regexp_replace(coalesce(p_event->>'page_path',''), '[<>[:cntrl:]]', '', 'g'),240);
  if v_page_path = '' or left(v_page_path,2) = '//' then
    raise exception 'invalid page path';
  end if;

  v_expected_path := substring(v_property.canonical_url from '^https?://[^/]+(/.*)$');
  if v_property.property_kind = 'hub_store' and v_expected_path is not null
     and v_page_path is distinct from v_expected_path
     and left(v_page_path, char_length(v_expected_path) + 1) is distinct from v_expected_path || '/' then
    raise exception 'analytics store path mismatch';
  end if;

  v_minute := date_trunc('minute', now());
  insert into public.analytics_property_rate_limits(property_id, window_started_at, event_count)
  values (v_property.id, v_minute, 1)
  on conflict (property_id) do update set
    window_started_at = case
      when public.analytics_property_rate_limits.window_started_at < v_minute then v_minute
      else public.analytics_property_rate_limits.window_started_at
    end,
    event_count = case
      when public.analytics_property_rate_limits.window_started_at < v_minute then 1
      else public.analytics_property_rate_limits.event_count + 1
    end
  returning event_count into v_rate_count;
  if v_rate_count > 1200 then raise exception 'analytics property rate limit exceeded'; end if;

  insert into public.website_analytics_events(
    event_id, visitor_id, session_id, event_type, page_path, service_key,
    source, medium, campaign, referrer_host, property_id, device_class, page_title
  ) values (
    v_event_id, v_visitor_id, v_session_id, v_event_type, v_page_path,
    case when v_event_type = 'service_click' then nullif(left(p_event->>'service_key',32),'') else null end,
    nullif(left(p_event->>'source',100),''),
    nullif(left(p_event->>'medium',100),''),
    nullif(left(p_event->>'campaign',120),''),
    nullif(left(p_event->>'referrer_host',160),''),
    v_property.id,
    case when p_event->>'device_class' in ('mobile','desktop','tablet') then p_event->>'device_class' else 'unknown' end,
    nullif(left(regexp_replace(coalesce(p_event->>'page_title',''),'[<>[:cntrl:]]','','g'),200),'')
  )
  on conflict(event_id) do nothing;

  return true;
end;
$event$;

revoke all on function public.record_property_analytics_event(jsonb) from public;
grant execute on function public.record_property_analytics_event(jsonb) to anon, authenticated;
