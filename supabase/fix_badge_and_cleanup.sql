-- 1) Fix: sellers must never set the Verified badge themselves.
--    (security definer made current_user = owner, so the old check never ran.)
create or replace function public.products_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not public.is_admin() then
    new.verified := coalesce((select d.verified from public.dealers d where d.id = new.seller_id), false);
    if tg_op = 'INSERT' then
      new.rating := 0; new.reviews := 0;
    else
      new.rating := old.rating; new.reviews := old.reviews;
    end if;
  end if;
  return new;
end $$;

-- 2) Remove all E2E test data (test accounts e2e-...@gobuildbazaar.com and their products/orders).
begin;
delete from public.order_items where order_id in (
  select id from public.orders where user_id in (select id from auth.users where email like 'e2e-%@gobuildbazaar.com')
     or seller_id in (select id from auth.users where email like 'e2e-%@gobuildbazaar.com'));
delete from public.orders where user_id in (select id from auth.users where email like 'e2e-%@gobuildbazaar.com')
     or seller_id in (select id from auth.users where email like 'e2e-%@gobuildbazaar.com');
delete from public.order_items where product_id like 'v_e2e%';
delete from public.products where id like 'v_e2e%';
delete from auth.users where email like 'e2e-%@gobuildbazaar.com';
commit;

-- Check: all should be 0
select (select count(*) from public.products where id like 'v_e2e%') as test_products,
       (select count(*) from auth.users where email like 'e2e-%@gobuildbazaar.com') as test_users,
       (select count(*) from public.dealers) as dealers;
