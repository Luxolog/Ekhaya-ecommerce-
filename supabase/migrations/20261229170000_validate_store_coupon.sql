-- Server-side coupon validation for checkout; returns the trusted discount value.
create or replace function public.validate_store_discount_code(p_store_slug text,p_code text,p_subtotal numeric)
returns table(discount_code_id uuid,code text,discount_type text,discount_value numeric,discount_amount numeric)
language plpgsql security definer set search_path=public,private
as $$
declare v_store_id uuid;v_coupon public.store_discount_codes%rowtype;v_amount numeric(12,2);
begin
 if p_subtotal is null or p_subtotal<0 then raise exception 'Invalid basket subtotal.';end if;
 select id into v_store_id from public.stores where slug=p_store_slug and status='published';
 if v_store_id is null then raise exception 'Store unavailable.';end if;
 select * into v_coupon from public.store_discount_codes where store_id=v_store_id and upper(code)=upper(trim(p_code)) and active=true for update;
 if not found then raise exception 'Coupon code is invalid or inactive.';end if;
 if v_coupon.starts_at is not null and v_coupon.starts_at>now() then raise exception 'This coupon is not active yet.';end if;
 if v_coupon.expires_at is not null and v_coupon.expires_at<=now() then raise exception 'This coupon has expired.';end if;
 if v_coupon.usage_limit is not null and v_coupon.usage_count>=v_coupon.usage_limit then raise exception 'This coupon has reached its usage limit.';end if;
 if p_subtotal<v_coupon.minimum_subtotal then raise exception 'Basket does not meet the minimum spend for this coupon.';end if;
 if v_coupon.discount_type='percentage' then v_amount:=round(p_subtotal*v_coupon.discount_value/100,2);else v_amount:=v_coupon.discount_value;end if;
 v_amount:=least(greatest(v_amount,0),p_subtotal);
 return query select v_coupon.id,v_coupon.code,v_coupon.discount_type,v_coupon.discount_value,v_amount;
end $$;
revoke all on function public.validate_store_discount_code(text,text,numeric) from public,anon,authenticated;
grant execute on function public.validate_store_discount_code(text,text,numeric) to service_role;
