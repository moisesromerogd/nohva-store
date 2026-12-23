-- Promote active Nohva Platform inventory to the canonical catalog source.
-- products remains available for editorial metadata on explicitly linked rows.
drop view public.catalog_products_live;

create view public.catalog_products_live
with (security_invoker = false)
as
select
  coalesce(p.id,1000000000000000000::bigint + (('x' || substr(md5(pi.id),1,15))::bit(60)::bigint)) as id,
  case when lower(pi.category) in ('belleza','skincare','beauty') then 'skincare' else 'tech' end as line,
  case
    when lower(pi.category) in ('belleza','skincare','beauty') then 'unidades'
    when lower(pi.name) ~ '(aud[ií]fono|airpods|microfono|micr[oó]fono|intercomunicador|kz castor)' then 'audifonos'
    when lower(pi.name) ~ '(smartwatch|reloj)' then 'relojes'
    when lower(pi.name) ~ '(gamer|gaming|mouse|mouses|teclado|gatillo)' then 'gaming'
    when lower(pi.name) ~ '(carro|auto|veh[ií]culo)' then 'auto'
    when lower(pi.name) ~ '(cargador|powerbank|adaptador)' then 'cargadores'
    else 'accesorios'
  end as category,
  pi.name,
  pi.sale_price_usd::numeric as price,
  coalesce(p.discount,false) as discount,
  coalesce(p.deliverytype,'delivery_gratis') as deliverytype,
  p.stockalert,
  pi.image_url as image,
  pi.gallery,
  pi.active,
  p.lastmodifiedby,
  p.lastmodifieddate,
  p.actiontype,
  coalesce(p."deliveryType",'delivery_gratis') as "deliveryType",
  p."stockAlert",
  coalesce(p.description,'') as description,
  coalesce(p.hashtags,'') as hashtags,
  p."lastModifiedBy",
  p."lastModifiedDate",
  p."actionType",
  pi.id as platform_inventory_id,
  case when pi.active then pi.stock else 0 end as platform_stock,
  true as stock_tracked,
  pi.active as platform_inventory_active
from public.platform_inventory pi
left join public.products p on p.platform_inventory_id=pi.id
where pi.active=true;

grant select on public.catalog_products_live to anon,authenticated;
comment on view public.catalog_products_live is
'Catalog listings are sourced from active Platform inventory. Products rows provide optional editorial metadata only; inventory stock and sale price are canonical.';