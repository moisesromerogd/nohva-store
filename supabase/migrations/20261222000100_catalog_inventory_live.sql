-- Nohva Store: expose canonical Platform stock to the public catalog.
-- Additive migration: preserves existing catalog products, images, descriptions and prices.
-- Only exact, unique product-name matches are linked automatically.

alter table public.products
  add column if not exists platform_inventory_id text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_platform_inventory_id_fkey'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_platform_inventory_id_fkey
      foreign key (platform_inventory_id)
      references public.platform_inventory(id)
      on update cascade
      on delete set null;
  end if;
end
$$;

create index if not exists products_platform_inventory_id_idx
  on public.products(platform_inventory_id);

-- Link only unique exact-name matches. No fuzzy matching or price/stock overwrite.
with unique_inventory_names as (
  select lower(btrim(name)) as normalized_name, min(id) as inventory_id
  from public.platform_inventory
  where active = true
  group by lower(btrim(name))
  having count(*) = 1
)
update public.products p
set platform_inventory_id = u.inventory_id
from unique_inventory_names u
where p.platform_inventory_id is null
  and lower(btrim(p.name)) = u.normalized_name;

create or replace view public.catalog_products_live
with (security_invoker = false)
as
select
  p.*,
  case when pi.active then pi.stock else 0 end as platform_stock,
  (pi.id is not null) as stock_tracked,
  coalesce(pi.active, false) as platform_inventory_active
from public.products p
left join public.platform_inventory pi
  on pi.id = p.platform_inventory_id;

grant select on public.catalog_products_live to anon, authenticated;

comment on column public.products.platform_inventory_id is
  'Optional link to the canonical Nohva Platform inventory item.';

comment on view public.catalog_products_live is
  'Public catalog projection with safe stock availability from Platform; excludes private inventory costs.';
