-- BuildBazaar: delete old TEST orders + "kjhg" and "Cement" products (owner confirmed 2026-11-24).
-- Run in Supabase -> SQL Editor. Safe to re-run.
begin;

delete from public.order_items where order_id::text in (
  'd8ded8fa-fe3d-4492-ad76-f3a3d9626f3d', 'e9cc96b4-3229-460a-baa9-05116234042c',
  'af8fd617-6a66-407c-b523-b62f6df79805', '9b35d7c1-9668-4137-a47d-3f4f49cdf8db',
  '01eea3be-4eea-44a2-b724-fb58c525583a', 'e1bdbb4c-fce3-4ace-b5aa-e844ccc00ad0',
  'f8fc2db0-cbcf-4547-a6f0-a28e77cb0145', '52a54931-2179-4ba4-b83f-46ab87668dc6',
  'aaa4133d-5fa3-4f96-82e1-39b4e828c496', '6c4ef2a3-e2a2-4330-b7ad-6b40f42bd6ce',
  'b632ac69-a24f-4dd6-afd8-61b71c45db48');

delete from public.orders where id::text in (
  'd8ded8fa-fe3d-4492-ad76-f3a3d9626f3d', 'e9cc96b4-3229-460a-baa9-05116234042c',
  'af8fd617-6a66-407c-b523-b62f6df79805', '9b35d7c1-9668-4137-a47d-3f4f49cdf8db',
  '01eea3be-4eea-44a2-b724-fb58c525583a', 'e1bdbb4c-fce3-4ace-b5aa-e844ccc00ad0',
  'f8fc2db0-cbcf-4547-a6f0-a28e77cb0145', '52a54931-2179-4ba4-b83f-46ab87668dc6',
  'aaa4133d-5fa3-4f96-82e1-39b4e828c496', '6c4ef2a3-e2a2-4330-b7ad-6b40f42bd6ce',
  'b632ac69-a24f-4dd6-afd8-61b71c45db48');

delete from public.products where id in ('v_1ks6wim', 'v_pdyzomq');

commit;

-- Check: should list p1..p6 + River Sand only
select id, title, "priceCurrent" from public.products order by id;
