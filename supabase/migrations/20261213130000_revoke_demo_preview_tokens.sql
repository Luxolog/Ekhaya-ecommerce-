-- Allow the platform demo administrator to revoke every active preview for a store.
create or replace function public.revoke_demo_preview_tokens(
  p_store_id uuid,
  p_revoked_by uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not exists (
    select 1 from private.demo_store_admins a where a.user_id = p_revoked_by
  ) then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  update private.demo_preview_tokens
  set revoked_at = now()
  where store_id = p_store_id and revoked_at is null;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.revoke_demo_preview_tokens(uuid,uuid) from public, anon, authenticated;
grant execute on function public.revoke_demo_preview_tokens(uuid,uuid) to service_role;

comment on function public.revoke_demo_preview_tokens(uuid,uuid) is
  'Revokes all active private demo preview links for a store; callable only by the service role and a registered platform demo administrator.';
