alter table public.deployment_approvals
  drop constraint if exists deployment_approvals_commit_sha_check;
alter table public.deployment_approvals
  add constraint deployment_approvals_commit_sha_check
  check (commit_sha ~ '^[0-9a-f]{40}$');

alter table public.deployment_approvals
  add constraint deployment_approvals_project_slug_check
  check (project_slug in ('ekhaya-hub', 'ekhaya-commerce-platform'));

create or replace function public.claim_deployment_approval(
  p_request_id uuid,
  p_project_slug text,
  p_commit_sha text
)
returns table(result text, approval_id uuid, project_slug text, target_environment text, commit_sha text)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_row public.deployment_approvals%rowtype;
begin
  if p_project_slug not in ('ekhaya-hub', 'ekhaya-commerce-platform')
     or p_commit_sha !~ '^[0-9a-f]{40}$' then
    return query select 'mismatch'::text, null::uuid, null::text, null::text, null::text;
    return;
  end if;

  select * into v_row
  from public.deployment_approvals
  where id = p_request_id
  for update;

  if not found then
    return query select 'not_found'::text, null::uuid, null::text, null::text, null::text;
    return;
  end if;

  if v_row.status <> 'approved' then
    return query select 'inactive'::text, null::uuid, null::text, null::text, null::text;
    return;
  end if;

  if v_row.expires_at <= now() then
    update public.deployment_approvals set status = 'expired' where id = p_request_id;
    return query select 'expired'::text, null::uuid, null::text, null::text, null::text;
    return;
  end if;

  if v_row.target_environment <> 'production'
     or v_row.project_slug <> p_project_slug
     or v_row.commit_sha <> p_commit_sha then
    return query select 'mismatch'::text, null::uuid, null::text, null::text, null::text;
    return;
  end if;

  update public.deployment_approvals
  set status = 'consumed'
  where id = p_request_id and status = 'approved';

  return query select 'claimed'::text, v_row.id, v_row.project_slug,
    v_row.target_environment, v_row.commit_sha;
end;
$function$;

revoke all on function public.claim_deployment_approval(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_deployment_approval(uuid, text, text) to service_role;

