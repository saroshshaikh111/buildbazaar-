-- BuildBazaar: remove automated test data and unproven ratings (2026-12-08).
-- Run in Supabase -> SQL Editor. Safe to re-run. It is all-or-nothing: any error changes nothing.
-- It does NOT touch real users, "Test cement" (v_pm7znff), or delete the 7 sample products.
-- Keep the samples until real dealer products are live: if the list is empty,
-- the phone app shows its own built-in demo items, which cannot be ordered.
begin;

create temp table t_users on commit drop as
  select id from auth.users where email like 'e2e-%@gobuildbazaar.com';
create temp table t_products on commit drop as
  select id from public.products where id like 'v_e2e%' or seller_id in (select id from t_users);
create temp table t_orders on commit drop as
  select id from public.orders
   where user_id in (select id from t_users) or seller_id in (select id from t_users)
      or id in (select order_id from public.order_items
                 where title in ('E2E TEST ITEM', 'TEST E2E - delete me')
                    or product_id in (select id from t_products));

delete from public.order_items where order_id in (select id from t_orders);
delete from public.orders      where id       in (select id from t_orders);
delete from public.products    where id       in (select id from t_products);
delete from auth.users         where id       in (select id from t_users);

-- Sample products: no made-up ratings, badges or "old price" discounts.
update public.products
   set rating = 0, reviews = 0, verified = false, tag = '', discount = null, "priceOld" = null
 where id in ('p1','p2','p3','p4','p5','p6','p_vendor_scv8rqiql');

commit;

-- Check: 7 samples + Test cement (and any real dealer products)
select id, title, "priceCurrent", rating, reviews, verified from public.products order by id;
