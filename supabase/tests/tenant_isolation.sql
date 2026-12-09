-- Tenant isolation and five-independent-merchant regression tests.
-- Run only against the disposable local Supabase CI database.
begin;

do $$
declare
  i integer;
  v_user uuid;
  v_store public.stores%rowtype;
  v_store_a uuid;
  v_store_b uuid;
  v_customer_a uuid;
  v_customer_b uuid;
  v_enquiry_a uuid;
  v_enquiry_b uuid;
begin
  -- Five independent merchant identities plus admin, manager, staff and unrelated user.
  for i in 1..9 loop
    v_user := ('f2000000-0000-4000-8000-' || lpad(i::text,12,'0'))::uuid;
    insert into auth.users
      (id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
    values
      (v_user,'authenticated','authenticated',format('tenant-ci-%s@example.invalid',i),'',now(),'{}'::jsonb,'{}'::jsonb,now(),now());
  end loop;

  for i in 1..5 loop
    v_user := ('f2000000-0000-4000-8000-' || lpad(i::text,12,'0'))::uuid;
    insert into public.store_subscriptions(user_id,plan_code,status)
    values (v_user,'free','active');

    perform set_config('request.jwt.claim.sub',v_user::text,true);
    perform set_config('request.jwt.claims',
      jsonb_build_object('sub',v_user,'role','authenticated','email',format('tenant-ci-%s@example.invalid',i),'email_confirmed_at',now())::text,true);
    v_store := public.create_store_for_current_user(
      format('Tenant CI Merchant %s',i),format('tenant-ci-merchant-%s',i),'Isolated tenant test fixture');
    if v_store.id is null or v_store.owner_user_id <> v_user then
      raise exception 'Independent merchant % failed to create its own Free store.',i;
    end if;
  end loop;

  select id into v_store_a from public.stores where slug='tenant-ci-merchant-1';
  select id into v_store_b from public.stores where slug='tenant-ci-merchant-2';
  update public.stores set status='published' where id in (v_store_a,v_store_b);

  -- Additional roles belong only to Merchant 1.
  insert into public.store_members(store_id,user_id,role)
  values
    (v_store_a,'f2000000-0000-4000-8000-000000000006','admin'),
    (v_store_a,'f2000000-0000-4000-8000-000000000007','manager'),
    (v_store_a,'f2000000-0000-4000-8000-000000000008','staff');

  insert into public.customers(store_id,email,first_name,last_name)
  values (v_store_a,'customer-a@example.invalid','Customer','A')
  returning id into v_customer_a;
  insert into public.customers(store_id,email,first_name,last_name)
  values (v_store_b,'customer-b@example.invalid','Customer','B')
  returning id into v_customer_b;

  insert into public.store_enquiries(store_id,customer_id,customer_email,customer_name,items)
  values (v_store_a,v_customer_a,'customer-a@example.invalid','Customer A',
    '[{"product_id":"00000000-0000-4000-8000-000000000001","name":"A item","quantity":1,"unit_price":10,"line_total":10}]'::jsonb)
  returning id into v_enquiry_a;
  insert into public.store_enquiries(store_id,customer_id,customer_email,customer_name,items)
  values (v_store_b,v_customer_b,'customer-b@example.invalid','Customer B',
    '[{"product_id":"00000000-0000-4000-8000-000000000002","name":"B item","quantity":1,"unit_price":20,"line_total":20}]'::jsonb)
  returning id into v_enquiry_b;

  perform set_config('test.store_a',v_store_a::text,true);
  perform set_config('test.store_b',v_store_b::text,true);
  perform set_config('test.enquiry_a',v_enquiry_a::text,true);
  perform set_config('test.enquiry_b',v_enquiry_b::text,true);
  perform set_config('test.customer_a',v_customer_a::text,true);
  perform set_config('test.customer_b',v_customer_b::text,true);
end;
$$;

-- Merchant 1: own data visible and mutable; Merchant 2 data invisible and immutable.
set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"f2000000-0000-4000-8000-000000000001","role":"authenticated","email":"tenant-ci-1@example.invalid"}',true);
do $$
declare n integer;
begin
  select count(*) into n from public.store_enquiries where store_id=current_setting('test.store_a')::uuid;
  if n <> 1 then raise exception 'Merchant 1 cannot read its own enquiry.'; end if;
  select count(*) into n from public.store_enquiries where store_id=current_setting('test.store_b')::uuid;
  if n <> 0 then raise exception 'Merchant 1 can read Merchant 2 enquiries.'; end if;
  select count(*) into n from public.customers where id=current_setting('test.customer_b')::uuid;
  if n <> 0 then raise exception 'Merchant 1 can read Merchant 2 customer data.'; end if;
  update public.store_enquiries set status='contacted'
    where id=current_setting('test.enquiry_a')::uuid and store_id=current_setting('test.store_a')::uuid;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Merchant 1 could not update its own enquiry.'; end if;
  update public.store_enquiries set status='declined'
    where id=current_setting('test.enquiry_b')::uuid and store_id=current_setting('test.store_b')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Merchant 1 modified Merchant 2 enquiry.'; end if;
end;
$$;
reset role;

-- Merchant 2 cannot read or modify Merchant 1's enquiry or customer data.
set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"f2000000-0000-4000-8000-000000000002","role":"authenticated","email":"tenant-ci-2@example.invalid"}',true);
do $$
declare n integer;
begin
  select count(*) into n from public.store_enquiries where store_id=current_setting('test.store_b')::uuid;
  if n <> 1 then raise exception 'Merchant 2 cannot read its own enquiry.'; end if;
  select count(*) into n from public.store_enquiries where id=current_setting('test.enquiry_a')::uuid;
  if n <> 0 then raise exception 'Merchant 2 can read Merchant 1 enquiry.'; end if;
  select count(*) into n from public.customers where id=current_setting('test.customer_a')::uuid;
  if n <> 0 then raise exception 'Merchant 2 can read Merchant 1 customer data.'; end if;
  update public.store_enquiries set status='declined'
    where id=current_setting('test.enquiry_a')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Merchant 2 modified Merchant 1 enquiry.'; end if;
end;
$$;
reset role;

-- Admin and manager may manage enquiries for their own store.
set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"f2000000-0000-4000-8000-000000000006","role":"authenticated","email":"tenant-ci-6@example.invalid"}',true);
do $$
declare n integer;
begin
  select count(*) into n from public.store_enquiries where store_id=current_setting('test.store_a')::uuid;
  if n <> 1 then raise exception 'Store admin cannot read store enquiries.'; end if;
  update public.store_enquiries set status='quoted' where id=current_setting('test.enquiry_a')::uuid;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Store admin cannot update store enquiry.'; end if;
end;
$$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000007',true);
select set_config('request.jwt.claims','{"sub":"f2000000-0000-4000-8000-000000000007","role":"authenticated","email":"tenant-ci-7@example.invalid"}',true);
do $$
declare n integer;
begin
  select count(*) into n from public.store_enquiries where store_id=current_setting('test.store_a')::uuid;
  if n <> 1 then raise exception 'Store manager cannot read store enquiries.'; end if;
  update public.store_enquiries set status='accepted' where id=current_setting('test.enquiry_a')::uuid;
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Store manager cannot update store enquiry.'; end if;
end;
$$;
reset role;

-- Staff is a store member but not a manager: no enquiry SELECT or UPDATE.
set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000008',true);
select set_config('request.jwt.claims','{"sub":"f2000000-0000-4000-8000-000000000008","role":"authenticated","email":"tenant-ci-8@example.invalid"}',true);
do $$
declare n integer;
begin
  select count(*) into n from public.store_enquiries where store_id=current_setting('test.store_a')::uuid;
  if n <> 0 then raise exception 'Staff can read merchant enquiries.'; end if;
  update public.store_enquiries set status='closed' where id=current_setting('test.enquiry_a')::uuid;
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'Staff can update merchant enquiries.'; end if;
end;
$$;
reset role;

-- Unrelated authenticated user cannot see either merchant's private data.
set local role authenticated;
select set_config('request.jwt.claim.sub','f2000000-0000-4000-8000-000000000009',true);
select set_config('request.jwt.claims','{"sub":"f2000000-0000-4000-8000-000000000009","role":"authenticated","email":"tenant-ci-9@example.invalid"}',true);
do $$
declare n integer;
begin
  select count(*) into n from public.store_enquiries;
  if n <> 0 then raise exception 'Unrelated user can read private enquiries.'; end if;
  select count(*) into n from public.customers;
  if n <> 0 then raise exception 'Unrelated user can read private customer records.'; end if;
end;
$$;
reset role;

-- Anonymous access must not be granted on either private table.
set local role anon;
do $$
begin
  begin
    perform 1 from public.store_enquiries;
    raise exception 'Anonymous role unexpectedly has SELECT access to enquiries.';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.customers;
    raise exception 'Anonymous role unexpectedly has SELECT access to customers.';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;

rollback;
