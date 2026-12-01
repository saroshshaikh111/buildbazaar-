-- BuildBazaar: dealer profiles, GST-verified badge, dealer-owned orders.
-- Run in Supabase -> SQL Editor AFTER rls_policies.sql. Re-runnable.
-- Safe for mobile 1.0.2: it only ADDS a table and a nullable column; old reads keep working.
begin;

-- 1. Dealer profile (one row per seller account). Written only by server code.
create table if not exists public.dealers (
  id          uuid primary key references auth.users(id) on delete cascade,
  shop_name   text not null,
  phone       text not null,
  area        text not null,
  gstin       text,                          -- optional; format-checked by the server
  verified    boolean not null default false, -- set ONLY by the admin after checking GSTIN
  verified_at timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.dealers enable row level security;
revoke insert, update, delete on public.dealers from anon, authenticated;
drop policy if exists dealers_read on public.dealers;
create policy dealers_read on public.dealers for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- 2. Product badge = dealer's badge. Sellers can never set it themselves.
create or replace function public.products_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- security definer makes current_user the owner, so check the caller's JWT role instead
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
drop trigger if exists products_guard on public.products;
create trigger products_guard before insert or update on public.products
  for each row execute function public.products_guard();

-- 3. Each order belongs to ONE dealer (checkout splits carts per dealer).
alter table public.orders add column if not exists seller_id uuid references auth.users(id);
create index if not exists orders_seller_id_idx on public.orders(seller_id);

drop policy if exists orders_read on public.orders;
create policy orders_read on public.orders for select to authenticated
  using (user_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

drop policy if exists order_items_read on public.order_items;
create policy order_items_read on public.order_items for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and (o.user_id = auth.uid() or o.seller_id = auth.uid() or public.is_admin())
  ));

commit;

-- Check
select count(*) as dealers from public.dealers;
