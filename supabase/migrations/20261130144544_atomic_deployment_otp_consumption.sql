create or replace function public.consume_deployment_otp(
  p_request_id uuid,
  p_user_id uuid,
  p_candidate_hash text
)
returns table (
  result text,
  approval_id uuid,
  project_slug text,
  target_environment text,
  commit_sha text,
  approved_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_row public.deployment_approvals%rowtype;
  v_now timestamptz := now();
begin
  select * into v_row
  from public.deployment_approvals
  where id = p_request_id and created_by = p_user_id
  for update;

  if not found then
    return query select 'not_found'::text, null::uuid, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  if v_row.status <> 'pending' then
    return query select 'inactive'::text, null::uuid, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  if v_row.expires_at <= v_now then
    update public.deployment_approvals set status = 'expired'
    where id = p_request_id;
    return query select 'expired'::text, null::uuid, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  if v_row.attempts >= 5 then
    update public.deployment_approvals set status = 'locked'
    where id = p_request_id;
    return query select 'locked'::text, null::uuid, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  if v_row.otp_hash <> p_candidate_hash then
    update public.deployment_approvals
    set attempts = attempts + 1,
        status = case when attempts + 1 >= 5 then 'locked' else 'pending' end
    where id = p_request_id;
    return query select 'incorrect'::text, null::uuid, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;

  update public.deployment_approvals
  set status = 'approved', approved_at = v_now, otp_hash = 'consumed'
  where id = p_request_id;

  return query select 'approved'::text, p_request_id, v_row.project_slug,
    v_row.target_environment, v_row.commit_sha, v_now;
end;
$$;

revoke all on function public.consume_deployment_otp(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.consume_deployment_otp(uuid, uuid, text) to service_role;

