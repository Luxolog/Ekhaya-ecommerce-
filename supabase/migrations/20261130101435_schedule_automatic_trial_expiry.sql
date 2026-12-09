create or replace function public.process_my_trial_expiry()
returns void language plpgsql security definer set search_path = ''
as $function$
declare
  uid uuid := auth.uid();
  expired_count integer := 0;
  paid_plan_active boolean := false;
begin
  if uid is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  update public.store_subscriptions
  set status='expired',updated_at=now()
  where user_id=uid and status='trialing' and current_period_end is not null and current_period_end<=now();
  get diagnostics expired_count = row_count;

  select exists(
    select 1 from public.store_subscriptions ss join public.plans p on p.code=ss.plan_code
    where ss.user_id=uid and ss.status='active' and p.code<>'free' and p.is_active
  ) into paid_plan_active;

  if expired_count>0 and not paid_plan_active then
    with ranked as (
      select p.id,row_number() over(order by p.created_at,p.id) as position
      from public.products p join public.stores s on s.id=p.store_id where s.owner_user_id=uid
    )
    update public.products p
    set status=case when ranked.position>5 then 'draft' else p.status end,
        metadata=case when ranked.position>5 then coalesce(p.metadata,'{}'::jsonb)||jsonb_build_object('plan_locked',true)
          else coalesce(p.metadata,'{}'::jsonb)-'plan_locked' end,updated_at=now()
    from ranked where ranked.id=p.id;

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
    select uid,'free','active','manual',now()
    where not exists(select 1 from public.store_subscriptions where user_id=uid and status='active');
  elsif paid_plan_active then
    update public.products p set metadata=coalesce(p.metadata,'{}'::jsonb)-'plan_locked',updated_at=now()
    from public.stores s where s.id=p.store_id and s.owner_user_id=uid
      and coalesce(p.metadata->>'plan_locked','false')='true';
  end if;
end;
$function$;

create or replace function private.expire_ended_trials()
returns integer language plpgsql security definer set search_path = ''
as $function$
declare
  affected integer := 0;
  merchant record;
begin
  for merchant in
    select distinct user_id from public.store_subscriptions
    where status='trialing' and current_period_end is not null and current_period_end<=now()
  loop
    update public.store_subscriptions set status='expired',updated_at=now()
    where user_id=merchant.user_id and status='trialing'
      and current_period_end is not null and current_period_end<=now();

    with ranked as (
      select p.id,row_number() over(order by p.created_at,p.id) as position
      from public.products p join public.stores s on s.id=p.store_id
      where s.owner_user_id=merchant.user_id
    )
    update public.products p
    set status=case when ranked.position>5 then 'draft' else p.status end,
        metadata=case when ranked.position>5 then coalesce(p.metadata,'{}'::jsonb)||jsonb_build_object('plan_locked',true)
          else coalesce(p.metadata,'{}'::jsonb)-'plan_locked' end,
        updated_at=now()
    from ranked where ranked.id=p.id;

    insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
    select merchant.user_id,'free','active','manual',now()
    where not exists(
      select 1 from public.store_subscriptions
      where user_id=merchant.user_id and status='active'
    );

    affected := affected + 1;
  end loop;
  return affected;
end;
$function$;
revoke all on function private.expire_ended_trials() from public,anon,authenticated;

create extension if not exists pg_cron with schema pg_catalog;
select cron.unschedule(jobid) from cron.job where jobname='ekhaya-expire-ended-trials';
select cron.schedule('ekhaya-expire-ended-trials','*/15 * * * *','select private.expire_ended_trials();');

