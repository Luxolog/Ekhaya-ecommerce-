-- Bind each approval to the immutable Vercel project ID as well as slug and commit.
alter table public.deployment_approvals
  add column if not exists vercel_project_id text;

update public.deployment_approvals
set vercel_project_id = case project_slug
  when 'ekhaya-hub' then 'prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs'
  when 'ekhaya-commerce-platform' then 'prj_3uM8bUcc7EMtirwBU7JjXU0mkT7j'
  else null
end
where vercel_project_id is null;

alter table public.deployment_approvals
  alter column vercel_project_id set not null;

do $migration$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'deployment_approvals_vercel_project_id_check'
      and conrelid = 'public.deployment_approvals'::regclass
  ) then
    alter table public.deployment_approvals
      add constraint deployment_approvals_vercel_project_id_check
      check (
        (project_slug = 'ekhaya-hub' and vercel_project_id = 'prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs')
        or
        (project_slug = 'ekhaya-commerce-platform' and vercel_project_id = 'prj_3uM8bUcc7EMtirwBU7JjXU0mkT7j')
      );
  end if;
end;
$migration$;

drop function if exists public.claim_deployment_approval(uuid, text, text);

create or replace function public.claim_deployment_approval(
  p_request_id uuid,
  p_project_slug text,
  p_vercel_project_id text,
  p_commit_sha text
)
returns table(result text, approval_id uuid, project_slug text, vercel_project_id text, target_environment text, commit_sha text)
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_row public.deployment_approvals%rowtype;
begin
  if p_project_slug not in ('ekhaya-hub', 'ekhaya-commerce-platform')
     or p_commit_sha !~ '^[0-9a-f]{40}$'
     or (p_project_slug = 'ekhaya-hub' and p_vercel_project_id is distinct from 'prj_DdPuHd84pQb2A0X82pGBIbSZ4RVs')
     or (p_project_slug = 'ekhaya-commerce-platform' and p_vercel_project_id is distinct from 'prj_3uM8bUcc7EMtirwBU7JjXU0mkT7j') then
    return query select 'mismatch'::text, null::uuid, null::text, null::text, null::text, null::text;
    return;
  end if;

  select * into v_row
  from public.deployment_approvals
  where id = p_request_id
  for update;

  if not found then
    return query select 'not_found'::text, null::uuid, null::text, null::text, null::text, null::text;
    return;
  end if;

  if v_row.status <> 'approved' then
    return query select 'inactive'::text, null::uuid, null::text, null::text, null::text, null::text;
    return;
  end if;

  if v_row.expires_at <= now() then
    update public.deployment_approvals set status = 'expired' where id = p_request_id;
    return query select 'expired'::text, null::uuid, null::text, null::text, null::text, null::text;
    return;
  end if;

  if v_row.target_environment <> 'production'
     or v_row.project_slug <> p_project_slug
     or v_row.vercel_project_id is distinct from p_vercel_project_id
     or v_row.commit_sha <> p_commit_sha then
    return query select 'mismatch'::text, null::uuid, null::text, null::text, null::text, null::text;
    return;
  end if;

  update public.deployment_approvals
  set status = 'consumed'
  where id = p_request_id and status = 'approved';

  return query select 'claimed'::text, v_row.id, v_row.project_slug,
    v_row.vercel_project_id, v_row.target_environment, v_row.commit_sha;
end;
$function$;

revoke all on function public.claim_deployment_approval(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.claim_deployment_approval(uuid, text, text, text) to service_role;
