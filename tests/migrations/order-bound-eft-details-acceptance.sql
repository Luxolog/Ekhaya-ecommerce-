\set ON_ERROR_STOP on
-- Order-bound EFT details: only valid pending EFT orders for the matching
-- published store may return merchant bank data, and only service_role may call.
do $$
declare
  v_store uuid := '10000000-0000-4000-8000-000000000001';
  v_order uuid := '30000000-0000-4000-8000-000000000021';
  v_paid uuid := '30000000-0000-4000-8000-000000000022';
  v_other_store uuid := '10000000-0000-4000-8000-000000000002';
  v_non_eft uuid := '30000000-0000-4000-8000-000000000023';
  v_rows integer;
  v_account text;
begin
  insert into public.stores(id,owner_user_id,name,slug,status)
  values(v_store,'20000000-0000-4000-8000-000000000001','Test Store','test-store','published'),
        (v_other_store,'20000000-0000-4000-8000-000000000001','Other Store','other-store','published');
  insert into public.store_eft_settings(store_id,enabled,bank_name,account_name,account_number,branch_code,account_type,payment_instructions)
  values(v_store,true,'Test Bank','Merchant Test','987654321','12345','Cheque','Use order ID');
  insert into public.orders(id,store_id,grand_total,payment_method,payment_status)
  values(v_order,v_store,99,'eft','unpaid'),
        (v_paid,v_store,99,'eft','paid'),
        (v_non_eft,v_store,99,'payfast','unpaid');

  select count(*),max(account_number) into v_rows,v_account
  from public.get_order_eft_payment_details(v_order,v_store);
  if v_rows<>1 or v_account<>'987654321' then
    raise exception 'Valid unpaid EFT order should return its configured bank details';
  end if;
  if exists(select 1 from public.get_order_eft_payment_details(v_paid,v_store)) then
    raise exception 'Paid order must not return EFT bank details';
  end if;
  if exists(select 1 from public.get_order_eft_payment_details(v_non_eft,v_store)) then
    raise exception 'Non-EFT order must not return EFT bank details';
  end if;
  if exists(select 1 from public.get_order_eft_payment_details(v_order,v_other_store)) then
    raise exception 'Wrong store must not return EFT bank details';
  end if;
  if exists(select 1 from public.get_order_eft_payment_details('30000000-0000-4000-8000-000000000099',v_store)) then
    raise exception 'Unknown order must not return EFT bank details';
  end if;
  if has_function_privilege('anon','public.get_order_eft_payment_details(uuid,uuid)','EXECUTE')
     or has_function_privilege('authenticated','public.get_order_eft_payment_details(uuid,uuid)','EXECUTE')
     or not has_function_privilege('service_role','public.get_order_eft_payment_details(uuid,uuid)','EXECUTE') then
    raise exception 'Order-bound EFT detail RPC must be restricted to service_role';
  end if;
end $$;
