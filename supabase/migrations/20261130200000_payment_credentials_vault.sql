create table if not exists public.store_payment_secrets (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id) on delete cascade,
 provider text not null check(provider in ('payfast','paystack')),
 credentials_ciphertext text not null,
 credentials_iv text not null,
 credentials_auth_tag text not null,
 environment text not null default 'sandbox' check(environment in ('sandbox','live')),
 connection_status text not null default 'not_tested' check(connection_status in ('not_tested','verified','failed')),
 last_tested_at timestamptz,last_error text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(store_id,provider)
);
alter table public.store_payment_secrets enable row level security;
revoke all on public.store_payment_secrets from anon,authenticated,public;
create trigger set_updated_at_store_payment_secrets before update on public.store_payment_secrets for each row execute function public.set_updated_at();
create or replace function public.get_store_payment_secret(p_store_id uuid,p_provider text)
returns table(credentials_ciphertext text,credentials_iv text,credentials_auth_tag text,environment text,connection_status text,last_tested_at timestamptz)
language plpgsql security definer set search_path=public,private as $$
begin
 if not private.is_store_manager(p_store_id) then raise exception 'Not authorised'; end if;
 return query select v.credentials_ciphertext,v.credentials_iv,v.credentials_auth_tag,v.environment,v.connection_status,v.last_tested_at from public.store_payment_secrets v where v.store_id=p_store_id and v.provider=p_provider;
end; $$;
create or replace function public.save_store_payment_secret(p_store_id uuid,p_provider text,p_ciphertext text,p_iv text,p_tag text,p_environment text)
returns void language plpgsql security definer set search_path=public,private as $$
begin
 if not private.is_store_manager(p_store_id) then raise exception 'Not authorised'; end if;
 if p_provider not in ('payfast','paystack') or p_environment not in ('sandbox','live') or p_ciphertext is null or p_iv is null or p_tag is null then raise exception 'Invalid payment credentials'; end if;
 insert into public.store_payment_secrets(store_id,provider,credentials_ciphertext,credentials_iv,credentials_auth_tag,environment,connection_status,last_tested_at,last_error)
 values(p_store_id,p_provider,p_ciphertext,p_iv,p_tag,p_environment,'not_tested',null,null)
 on conflict(store_id,provider) do update set credentials_ciphertext=excluded.credentials_ciphertext,credentials_iv=excluded.credentials_iv,credentials_auth_tag=excluded.credentials_auth_tag,environment=excluded.environment,connection_status='not_tested',last_tested_at=null,last_error=null;
 insert into public.payment_provider_connections(store_id,provider,display_name,status,public_config)
 values(p_store_id,p_provider,case when p_provider='payfast' then 'PayFast' else 'Paystack' end,'pending',jsonb_build_object('environment',p_environment))
 on conflict(store_id,provider) do update set status='pending',public_config=excluded.public_config;
end; $$;
create or replace function public.update_store_payment_test_status(p_store_id uuid,p_provider text,p_status text,p_error text default null)
returns void language plpgsql security definer set search_path=public,private as $$
begin
 if not private.is_store_manager(p_store_id) then raise exception 'Not authorised'; end if;
 if p_status not in ('verified','failed') then raise exception 'Invalid status'; end if;
 update public.store_payment_secrets set connection_status=p_status,last_tested_at=now(),last_error=case when p_status='failed' then left(coalesce(p_error,'Payment credential test failed'),500) else null end where store_id=p_store_id and provider=p_provider;
 update public.payment_provider_connections set status=case when p_status='verified' then 'connected' else 'error' end,last_verified_at=case when p_status='verified' then now() else last_verified_at end where store_id=p_store_id and provider=p_provider;
end; $$;
grant execute on function public.get_store_payment_secret(uuid,text) to authenticated;
grant execute on function public.save_store_payment_secret(uuid,text,text,text,text,text) to authenticated;
grant execute on function public.update_store_payment_test_status(uuid,text,text,text) to authenticated;
