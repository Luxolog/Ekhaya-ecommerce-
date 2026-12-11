-- Owner-only Hub activity feed. Event rows are created by database triggers so
-- successful business changes and their events commit or roll back together.
create table if not exists public.owner_portal_activity_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  event_category text not null check (event_category in ('merchant','store','product','domain','subscription','customer')),
  actor_type text not null default 'system' check (actor_type in ('merchant','owner','system','customer')),
  actor_id uuid,
  merchant_id uuid references auth.users(id) on delete set null,
  store_id uuid references public.stores(id) on delete set null,
  target_type text not null,
  target_id text,
  description text not null,
  outcome text not null default 'success' check (outcome in ('success','failure')),
  correlation_id text,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists owner_portal_activity_created_idx on public.owner_portal_activity_events(created_at desc);
create index if not exists owner_portal_activity_category_created_idx on public.owner_portal_activity_events(event_category,created_at desc);
create index if not exists owner_portal_activity_merchant_created_idx on public.owner_portal_activity_events(merchant_id,created_at desc);
create index if not exists owner_portal_activity_store_created_idx on public.owner_portal_activity_events(store_id,created_at desc);
alter table public.owner_portal_activity_events enable row level security;
revoke all on public.owner_portal_activity_events from public, anon, authenticated;
grant select on public.owner_portal_activity_events to service_role;

create or replace function public.capture_owner_portal_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_type text;
  v_category text;
  v_actor_id uuid;
  v_merchant_id uuid;
  v_store_id uuid;
  v_target_type text;
  v_target_id text;
  v_description text;
  v_metadata jsonb := '{}'::jsonb;
  v_outcome text := 'success';
begin
  v_actor_id := auth.uid();

  if tg_table_schema = 'auth' and tg_table_name = 'users' then
    v_category := 'merchant';
    v_merchant_id := new.id;
    v_actor_id := new.id;
    v_target_type := 'merchant';
    v_target_id := new.id::text;
    if old.email_confirmed_at is null and new.email_confirmed_at is not null then
      v_event_type := 'merchant.email_verified';
      v_description := 'Merchant email address verified';
    elsif old.last_sign_in_at is distinct from new.last_sign_in_at and new.last_sign_in_at is not null then
      v_event_type := 'merchant.login';
      v_description := 'Merchant signed in';
    elsif old.banned_until is distinct from new.banned_until then
      v_event_type := 'merchant.account_access_changed';
      v_description := 'Merchant account access status changed';
      v_metadata := jsonb_build_object('accessRestricted',new.banned_until is not null and new.banned_until > now());
    else
      return null;
    end if;
  elsif tg_table_name = 'profiles' then
    v_category := 'merchant';
    v_merchant_id := coalesce(new.id, old.id);
    v_target_type := 'merchant';
    v_target_id := v_merchant_id::text;
    if tg_op = 'INSERT' then
      v_event_type := 'merchant.registered';
      v_description := 'Merchant account registered';
      v_metadata := jsonb_build_object('profileCreated', true);
    elsif (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
      v_event_type := 'merchant.profile_updated';
      v_description := 'Merchant profile updated';
    else
      return null;
    end if;
  elsif tg_table_name = 'stores' then
    v_category := 'store';
    v_store_id := coalesce(new.id, old.id);
    v_merchant_id := coalesce(new.owner_user_id, old.owner_user_id);
    v_target_type := 'store';
    v_target_id := v_store_id::text;
    if tg_op = 'INSERT' then
      v_event_type := 'store.created';
      v_description := 'Store created';
      v_metadata := jsonb_build_object('status', new.status, 'slug', new.slug);
    elsif tg_op = 'DELETE' then
      v_event_type := 'store.deleted';
      v_description := 'Store deleted';
      v_metadata := jsonb_build_object('previousStatus',old.status);
    elsif old.status is distinct from new.status and new.status = 'published' then
      v_event_type := 'store.published';
      v_description := 'Store published';
      v_metadata := jsonb_build_object('previousStatus', old.status, 'status', new.status);
    elsif old.status is distinct from new.status and new.status = 'suspended' then
      v_event_type := 'store.suspended';
      v_description := 'Store suspended';
      v_metadata := jsonb_build_object('previousStatus', old.status, 'status', new.status);
    elsif old.status is distinct from new.status and new.status = 'draft' then
      v_event_type := 'store.unpublished';
      v_description := 'Store unpublished';
      v_metadata := jsonb_build_object('previousStatus', old.status, 'status', new.status);
    elsif old.settings->>'theme' is distinct from new.settings->>'theme' then
      v_event_type := 'store.theme_changed';
      v_description := 'Store theme changed';
    elsif (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
      v_event_type := 'store.updated';
      v_description := 'Store settings updated';
    else
      return null;
    end if;
  elsif tg_table_name = 'products' then
    v_category := 'product';
    v_store_id := coalesce(new.store_id, old.store_id);
    select owner_user_id into v_merchant_id from public.stores where id = v_store_id;
    v_target_type := 'product';
    v_target_id := coalesce(new.id, old.id)::text;
    if tg_op = 'INSERT' then
      v_event_type := 'product.created';
      v_description := 'Product created';
      v_metadata := jsonb_build_object('status', new.status, 'productType', new.product_type);
    elsif tg_op = 'DELETE' then
      v_event_type := 'product.deleted';
      v_description := 'Product deleted';
    elsif old.inventory_quantity is distinct from new.inventory_quantity then
      v_event_type := 'product.inventory_changed';
      v_description := 'Product inventory changed';
      v_metadata := jsonb_build_object('previousQuantity',old.inventory_quantity,'quantity',new.inventory_quantity);
    elsif old.status is distinct from new.status then
      v_event_type := case when new.status = 'published' then 'product.published' when new.status = 'archived' then 'product.archived' else 'product.status_changed' end;
      v_description := 'Product status changed';
      v_metadata := jsonb_build_object('previousStatus', old.status, 'status', new.status);
    elsif (to_jsonb(new) - 'updated_at') is distinct from (to_jsonb(old) - 'updated_at') then
      v_event_type := 'product.updated';
      v_description := 'Product details updated';
    else
      return null;
    end if;
  elsif tg_table_name = 'store_domains' then
    v_category := 'domain';
    v_store_id := coalesce(new.store_id, old.store_id);
    select owner_user_id into v_merchant_id from public.stores where id = v_store_id;
    v_target_type := 'domain';
    v_target_id := coalesce(new.id, old.id)::text;
    if tg_op = 'INSERT' then
      v_event_type := 'domain.registered';
      v_description := 'Custom domain registered';
      v_metadata := jsonb_build_object('domain', new.domain, 'verificationStatus', new.verification_status, 'sslStatus', new.ssl_status);
    elsif tg_op = 'DELETE' then
      v_event_type := 'domain.disconnected';
      v_description := 'Custom domain disconnected';
      v_metadata := jsonb_build_object('domain', old.domain);
    elsif old.verification_status is distinct from new.verification_status then
      v_event_type := 'domain.dns_' || new.verification_status;
      v_description := 'Custom domain DNS verification status changed';
      v_metadata := jsonb_build_object('domain', new.domain, 'previousStatus', old.verification_status, 'status', new.verification_status);
    elsif old.ssl_status is distinct from new.ssl_status then
      v_event_type := 'domain.ssl_' || new.ssl_status;
      v_description := 'Custom domain SSL status changed';
      v_metadata := jsonb_build_object('domain', new.domain, 'previousStatus', old.ssl_status, 'status', new.ssl_status);
    else
      return null;
    end if;
  elsif tg_table_name = 'store_subscriptions' then
    v_category := 'subscription';
    v_merchant_id := coalesce(new.user_id, old.user_id);
    v_target_type := 'subscription';
    v_target_id := coalesce(new.id, old.id)::text;
    if tg_op = 'INSERT' then
      v_event_type := 'subscription.created';
      v_description := 'Merchant subscription created';
      v_metadata := jsonb_build_object('plan', new.plan_code, 'status', new.status);
    elsif old.status is distinct from new.status then
      v_event_type := 'subscription.status_changed';
      v_description := 'Merchant subscription status changed';
      v_metadata := jsonb_build_object('plan', new.plan_code, 'previousStatus', old.status, 'status', new.status);
    elsif old.plan_code is distinct from new.plan_code then
      v_event_type := 'subscription.plan_changed';
      v_description := 'Merchant subscription plan changed';
      v_metadata := jsonb_build_object('previousPlan', old.plan_code, 'plan', new.plan_code);
    else
      return null;
    end if;
  elsif tg_table_name = 'platform_subscription_payments' then
    v_category := 'subscription';
    v_merchant_id := coalesce(new.user_id,old.user_id);
    v_target_type := 'subscription_payment';
    v_target_id := coalesce(new.id,old.id)::text;
    if tg_op = 'INSERT' then
      v_event_type := 'subscription.payment_' || new.status;
      v_description := 'Subscription payment record created';
      v_metadata := jsonb_build_object('provider',new.provider,'status',new.status);
    elsif old.status is distinct from new.status then
      v_event_type := 'subscription.payment_' || new.status;
      v_description := 'Subscription payment status changed';
      v_metadata := jsonb_build_object('provider',new.provider,'previousStatus',old.status,'status',new.status);
    else
      return null;
    end if;
  elsif tg_table_name = 'store_enquiries' then
    v_category := 'customer';
    v_store_id := coalesce(new.store_id, old.store_id);
    select owner_user_id into v_merchant_id from public.stores where id = v_store_id;
    v_target_type := 'store_enquiry';
    v_target_id := coalesce(new.id, old.id)::text;
    if tg_op = 'INSERT' then
      v_event_type := 'customer.enquiry_received';
      v_description := 'A customer enquiry was received';
      v_metadata := jsonb_build_object('status', new.status, 'itemCount', jsonb_array_length(new.items));
    elsif old.status is distinct from new.status then
      v_event_type := 'customer.enquiry_status_changed';
      v_description := 'Customer enquiry status changed';
      v_metadata := jsonb_build_object('previousStatus', old.status, 'status', new.status);
    else
      return null;
    end if;
  else
    return null;
  end if;

  -- Keep the actor null for system-driven triggers; merchant ownership is
  -- represented separately by merchant_id and must not impersonate the actor.

  if v_event_type in ('domain.dns_failed','domain.ssl_failed','subscription.payment_failed') then
    v_outcome := 'failure';
  end if;

  insert into public.owner_portal_activity_events (
    event_type,event_category,actor_type,actor_id,merchant_id,store_id,
    target_type,target_id,description,outcome,safe_metadata
  ) values (
    v_event_type,v_category,
    case when v_actor_id is null then 'system' else 'merchant' end,
    v_actor_id,v_merchant_id,v_store_id,
    v_target_type,v_target_id,v_description,v_outcome,v_metadata
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

revoke all on function public.capture_owner_portal_activity() from public, anon, authenticated;

drop trigger if exists owner_activity_auth_user_update on auth.users;
create trigger owner_activity_auth_user_update after update of email_confirmed_at,last_sign_in_at on auth.users
for each row execute function public.capture_owner_portal_activity();

drop trigger if exists owner_activity_profiles_insert on public.profiles;
create trigger owner_activity_profiles_insert after insert on public.profiles
for each row execute function public.capture_owner_portal_activity();
drop trigger if exists owner_activity_profiles_update on public.profiles;
create trigger owner_activity_profiles_update after update on public.profiles
for each row execute function public.capture_owner_portal_activity();
drop trigger if exists owner_activity_stores on public.stores;
create trigger owner_activity_stores after insert or update or delete on public.stores
for each row execute function public.capture_owner_portal_activity();
drop trigger if exists owner_activity_products on public.products;
create trigger owner_activity_products after insert or update or delete on public.products
for each row execute function public.capture_owner_portal_activity();
drop trigger if exists owner_activity_domains on public.store_domains;
create trigger owner_activity_domains after insert or update or delete on public.store_domains
for each row execute function public.capture_owner_portal_activity();
drop trigger if exists owner_activity_subscriptions on public.store_subscriptions;
create trigger owner_activity_subscriptions after insert or update on public.store_subscriptions
for each row execute function public.capture_owner_portal_activity();
drop trigger if exists owner_activity_subscription_payments on public.platform_subscription_payments;
create trigger owner_activity_subscription_payments after insert or update on public.platform_subscription_payments
for each row execute function public.capture_owner_portal_activity();

drop trigger if exists owner_activity_enquiries on public.store_enquiries;
create trigger owner_activity_enquiries after insert or update on public.store_enquiries
for each row execute function public.capture_owner_portal_activity();

-- Profile rows are created by an auth.users trigger, so the profile insert
-- event is the reliable merchant-registration signal. No login tokens or PII
-- are copied into the activity table.
