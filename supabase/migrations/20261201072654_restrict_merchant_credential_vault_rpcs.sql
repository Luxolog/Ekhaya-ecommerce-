-- Keep merchant credential vault RPCs available only to authenticated store managers.
-- Each function still performs its own private.is_store_manager(p_store_id) check.
revoke all on function public.get_store_smtp_settings(uuid) from public, anon;
revoke all on function public.save_store_smtp_settings(uuid,text,integer,text,text,text,text,text,text,text,text) from public, anon;
revoke all on function public.update_store_smtp_test_status(uuid,text,text) from public, anon;

revoke all on function public.get_store_payment_secret(uuid,text) from public, anon;
revoke all on function public.save_store_payment_secret(uuid,text,text,text,text,text) from public, anon;
revoke all on function public.update_store_payment_test_status(uuid,text,text,text) from public, anon;

grant execute on function public.get_store_smtp_settings(uuid) to authenticated;
grant execute on function public.save_store_smtp_settings(uuid,text,integer,text,text,text,text,text,text,text,text) to authenticated;
grant execute on function public.update_store_smtp_test_status(uuid,text,text) to authenticated;

grant execute on function public.get_store_payment_secret(uuid,text) to authenticated;
grant execute on function public.save_store_payment_secret(uuid,text,text,text,text,text) to authenticated;
grant execute on function public.update_store_payment_test_status(uuid,text,text,text) to authenticated;

