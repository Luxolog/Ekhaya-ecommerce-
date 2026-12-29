-- Platform-admin store deletion. Retain merchant auth accounts; remove only selected store data.
create or replace function public.admin_delete_store(p_store_id uuid, p_confirmation_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store public.stores%rowtype;
  v_actor uuid := auth.uid();
  v_email text;
  v_admin_emails text[] := string_to_array(lower(coalesce(current_setting('app.settings.ekhaya_platform_admin_emails', true), '')), ',');
begin
  if v_actor is null then
    raise exception 'Sign in required';
  end if;

  select lower(email) into v_email from auth.users where id = v_actor;
  if v_email is null or not (v_email = any(v_admin_emails)) then
    raise exception 'Platform admin access required';
  end if;

  select * into v_store from public.stores where id = p_store_id for update;
  if not found then raise exception 'Store not found'; end if;
  if trim(coalesce(p_confirmation_name,'')) <> v_store.name then
    raise exception 'Store name confirmation does not match';
  end if;

  insert into public.audit_logs(store_id, actor_user_id, action, resource_type, resource_id, metadata)
  values (v_store.id, v_actor, 'platform_admin.store_deleted', 'stores', v_store.id::text,
    jsonb_build_object('store_name',v_store.name,'slug',v_store.slug,'owner_user_id',v_store.owner_user_id));

  -- Remove associated merchant/store data where FK constraints permit; auth.users remains intact.
  delete from public.store_members where store_id = v_store.id;
  delete from public.store_domains where store_id = v_store.id;
  delete from public.storefront_shipping_settings where store_id = v_store.id;
  delete from public.payment_provider_connections where store_id = v_store.id;
  delete from public.products where store_id = v_store.id;
  delete from public.orders where store_id = v_store.id;
  delete from public.stores where id = v_store.id;

  return jsonb_build_object('success',true,'store_id',v_store.id,'store_name',v_store.name,'merchant_account_retained',true);
end;
$$;

revoke all on function public.admin_delete_store(uuid,text) from public, anon, authenticated;
grant execute on function public.admin_delete_store(uuid,text) to authenticated;
