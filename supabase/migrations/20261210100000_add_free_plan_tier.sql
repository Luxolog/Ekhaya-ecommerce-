-- Seed the explicitly supported Free Ekhaya Hub tier.
-- Keep existing plan configuration intact if this code already exists.
insert into public.plans
  (code,name,monthly_price_zar,max_stores,max_products,max_product_images,
   max_digital_products,max_bookings,max_team_members,custom_domain,
   professional_email,customer_accounts,advanced_analytics,advanced_marketing,notifications)
values
  ('free','Free',0,1,5,3,0,0,1,false,false,false,false,false,'{"email":"basic"}'::jsonb)
on conflict (code) do nothing;
