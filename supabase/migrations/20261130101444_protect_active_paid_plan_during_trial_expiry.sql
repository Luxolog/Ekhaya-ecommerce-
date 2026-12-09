create or replace function private.expire_ended_trials()
returns integer language plpgsql security definer set search_path = ''
as $function$
declare affected integer:=0; merchant record; paid_plan_active boolean;
begin
  for merchant in
    select distinct user_id from public.store_subscriptions
    where status='trialing' and current_period_end is not null and current_period_end<=now()
  loop
    update public.store_subscriptions set status='expired',updated_at=now()
    where user_id=merchant.user_id and status='trialing'
      and current_period_end is not null and current_period_end<=now();

    select exists(
      select 1 from public.store_subscriptions ss join public.plans p on p.code=ss.plan_code
      where ss.user_id=merchant.user_id and ss.status='active' and p.code<>'free' and p.is_active
    ) into paid_plan_active;

    if not paid_plan_active then
      with ranked as (
        select p.id,row_number() over(order by p.created_at,p.id) as position
        from public.products p join public.stores s on s.id=p.store_id
        where s.owner_user_id=merchant.user_id
      )
      update public.products p
      set status=case when ranked.position>5 then 'draft' else p.status end,
          metadata=case when ranked.position>5 then coalesce(p.metadata,'{}'::jsonb)||jsonb_build_object('plan_locked',true)
            else coalesce(p.metadata,'{}'::jsonb)-'plan_locked' end,updated_at=now()
      from ranked where ranked.id=p.id;

      insert into public.store_subscriptions(user_id,plan_code,status,billing_provider,current_period_start)
      select merchant.user_id,'free','active','manual',now()
      where not exists(select 1 from public.store_subscriptions where user_id=merchant.user_id and status='active');
    else
      update public.products p set metadata=coalesce(p.metadata,'{}'::jsonb)-'plan_locked',updated_at=now()
      from public.stores s where s.id=p.store_id and s.owner_user_id=merchant.user_id
        and coalesce(p.metadata->>'plan_locked','false')='true';
    end if;
    affected:=affected+1;
  end loop;
  return affected;
end;
$function$;

