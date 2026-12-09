create or replace function public.get_store_smtp_settings(p_store_id uuid)
returns table(host text,port integer,secure_mode text,username text,from_name text,from_email text,reply_to text,connection_status text,last_tested_at timestamptz,password_ciphertext text,password_iv text,password_auth_tag text)
language plpgsql security definer set search_path=public,private as $$
begin
 if not private.is_store_manager(p_store_id) then raise exception 'Not authorised'; end if;
 return query select s.host,s.port,s.secure_mode,s.username,s.from_name,s.from_email,s.reply_to,s.connection_status,s.last_tested_at,s.password_ciphertext,s.password_iv,s.password_auth_tag from public.store_smtp_settings s where s.store_id=p_store_id;
end; $$;
create or replace function public.save_store_smtp_settings(p_store_id uuid,p_host text,p_port integer,p_secure_mode text,p_username text,p_password_ciphertext text,p_password_iv text,p_password_auth_tag text,p_from_name text,p_from_email text,p_reply_to text)
returns void language plpgsql security definer set search_path=public,private as $$
begin
 if not private.is_store_manager(p_store_id) then raise exception 'Not authorised'; end if;
 if p_host is null or length(p_host)>255 or p_port<1 or p_port>65535 or p_secure_mode not in ('ssl','starttls','none')
    or p_username is null or p_from_name is null or length(p_from_name)>100
    or p_from_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or (p_reply_to is not null and p_reply_to !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
    or p_password_ciphertext is null or p_password_iv is null or p_password_auth_tag is null then
   raise exception 'Invalid SMTP settings';
 end if;
 insert into public.store_smtp_settings(store_id,host,port,secure_mode,username,password_ciphertext,password_iv,password_auth_tag,from_name,from_email,reply_to,connection_status,last_tested_at,last_error)
 values(p_store_id,p_host,p_port,p_secure_mode,p_username,p_password_ciphertext,p_password_iv,p_password_auth_tag,p_from_name,p_from_email,p_reply_to,'not_tested',null,null)
 on conflict(store_id) do update set host=excluded.host,port=excluded.port,secure_mode=excluded.secure_mode,username=excluded.username,
 password_ciphertext=excluded.password_ciphertext,password_iv=excluded.password_iv,password_auth_tag=excluded.password_auth_tag,
 from_name=excluded.from_name,from_email=excluded.from_email,reply_to=excluded.reply_to,connection_status='not_tested',last_tested_at=null,last_error=null;
end; $$;
create or replace function public.update_store_smtp_test_status(p_store_id uuid,p_status text,p_error text default null)
returns void language plpgsql security definer set search_path=public,private as $$
begin
 if not private.is_store_manager(p_store_id) then raise exception 'Not authorised'; end if;
 if p_status not in ('verified','failed') then raise exception 'Invalid status'; end if;
 update public.store_smtp_settings set connection_status=p_status,last_tested_at=now(),last_error=case when p_status='failed' then left(coalesce(p_error,'SMTP connection test failed'),500) else null end where store_id=p_store_id;
end; $$;
grant execute on function public.get_store_smtp_settings(uuid) to authenticated;
grant execute on function public.save_store_smtp_settings(uuid,text,integer,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.update_store_smtp_test_status(uuid,text,text) to authenticated;
