-- BuildBazaar: remove junk test products and Claude's TEST order (2026-11-24).
-- Run in Supabase -> SQL Editor. Safe to re-run.
-- v_pdyzomq ("Cement") and v_1ks6wim ("kjhg") are KEPT for now: 11 old orders (Apr-Nov 2026)
-- point at them. Delete those only after the owner confirms the orders are tests.
begin;

-- Junk listings with no orders: "Delhi bricks", "Dharwad cement"
delete from public.products where id in ('v_a5ailac', 'v_b1yhmtk');

-- Claude's automated test order EB66F2E4 (₹99, COD, "TEST ORDER - delete me")
delete from public.order_items where order_id = 'eb66f2e4-3d7b-4746-a96d-70116c49a379';
delete from public.orders      where id       = 'eb66f2e4-3d7b-4746-a96d-70116c49a379';

commit;

-- Check
select id, title, "priceCurrent", origin_city from public.products order by id;
