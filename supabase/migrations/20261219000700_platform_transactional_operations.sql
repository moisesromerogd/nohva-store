-- Nohva Platform: transactional RPCs for inventory and sales.
-- These functions are additive and are not active until the migration is applied.
-- Frontend remains on the legacy local state until separately integrated and verified.

create or replace function public.platform_inventory_upsert(
  p_id text, p_name text, p_category text, p_stock integer,
  p_sale_price_usd numeric, p_cost_usd numeric, p_image_url text default null
)
returns text
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare v_role text := public.platform_role();
begin
  if auth.uid() is null or v_role not in ('owner','superadmin') then
    raise exception 'No autorizado para administrar inventario' using errcode='42501';
  end if;
  if nullif(trim(p_id),'') is null or nullif(trim(p_name),'') is null
     or p_stock < 0 or p_sale_price_usd < 0 or p_cost_usd < 0 then
    raise exception 'Datos de producto inválidos' using errcode='22023';
  end if;

  insert into public.platform_inventory
    (id,name,category,stock,sale_price_usd,image_url,created_by,updated_by)
  values
    (trim(p_id),trim(p_name),coalesce(trim(p_category),''),p_stock,
     round(p_sale_price_usd,2),nullif(trim(p_image_url),''),auth.uid(),auth.uid())
  on conflict (id) do update set
    name=excluded.name, category=excluded.category,
    sale_price_usd=excluded.sale_price_usd, image_url=excluded.image_url,
    updated_by=auth.uid(), updated_at=now(), active=true;

  insert into public.platform_inventory_costs(product_id,cost_usd,updated_by)
  values(trim(p_id),round(p_cost_usd,2),auth.uid())
  on conflict(product_id) do update set
    cost_usd=excluded.cost_usd,updated_by=auth.uid(),updated_at=now();

  return trim(p_id);
end;
$$;

create or replace function public.platform_restock_inventory(
  p_product_id text, p_quantity integer, p_reason text default null
)
returns integer
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare v_before integer; v_after integer;
begin
  if auth.uid() is null or not public.platform_is_owner() then
    raise exception 'No autorizado para modificar inventario' using errcode='42501';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad debe ser mayor que cero' using errcode='22023';
  end if;
  select stock into v_before from public.platform_inventory
   where id=p_product_id and active=true for update;
  if not found then raise exception 'Producto no encontrado' using errcode='P0002'; end if;
  v_after := v_before + p_quantity;
  update public.platform_inventory set stock=v_after,updated_by=auth.uid(),updated_at=now()
   where id=p_product_id;
  insert into public.platform_stock_movements
   (product_id,movement_type,quantity,stock_before,stock_after,reason,recorded_by)
  values(p_product_id,'restock',p_quantity,v_before,v_after,nullif(trim(p_reason),''),auth.uid());
  return v_after;
end;
$$;

create or replace function public.platform_create_sale_v2(
  p_client_name text, p_client_phone text, p_channel text, p_due_date date,
  p_notes text, p_items jsonb, p_discount_usd numeric default 0,
  p_delivery_usd numeric default 0, p_initial_payment jsonb default null
)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_sale uuid;
  v_subtotal numeric(12,2);
  v_total numeric(12,2);
  v_discount numeric(12,2) := round(coalesce(p_discount_usd,0),2);
  v_delivery numeric(12,2) := round(coalesce(p_delivery_usd,0),2);
  v_paid numeric(12,2) := 0;
  v_item jsonb;
  v_product_id text;
  v_qty integer;
  v_stock integer;
  v_line numeric(12,2);
  v_factor numeric;
begin
  if v_user is null or public.platform_role() not in ('owner','superadmin','employee') then
    raise exception 'No autorizado' using errcode='42501';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then
    raise exception 'La venta debe incluir productos' using errcode='22023';
  end if;
  if v_discount < 0 or v_delivery < 0 then
    raise exception 'Descuento o delivery inválido' using errcode='22023';
  end if;

  select round(sum((x->>'quantity')::integer * (x->>'unit_price_usd')::numeric),2)
    into v_subtotal
  from jsonb_array_elements(p_items) x
  where jsonb_typeof(x)='object'
    and coalesce((x->>'quantity')::integer,0)>0
    and coalesce((x->>'unit_price_usd')::numeric,-1)>=0
    and nullif(trim(x->>'product_name'),'') is not null;
  if v_subtotal is null or v_discount > v_subtotal then
    raise exception 'Productos o descuento inválidos' using errcode='22023';
  end if;
  v_total := round(v_subtotal-v_discount+v_delivery,2);

  -- Lock and validate all inventory rows before any mutation.
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_product_id := nullif(v_item->>'product_id','');
    v_qty := (v_item->>'quantity')::integer;
    if v_product_id is null or v_qty is null or v_qty <= 0 then
      raise exception 'Cada producto debe tener ID y cantidad válida' using errcode='22023';
    end if;
    select stock into v_stock from public.platform_inventory
      where id=v_product_id and active=true for update;
    if not found then raise exception 'Producto no encontrado: %',v_product_id using errcode='P0002'; end if;
    if v_stock < v_qty then raise exception 'Stock insuficiente para el producto %',v_product_id using errcode='22023'; end if;
  end loop;

  insert into public.platform_sales
    (seller_id,client_name,client_phone,channel,due_date,total_usd,notes,
     subtotal_usd,discount_usd,delivery_usd,payment_status)
  values(v_user,nullif(trim(p_client_name),''),nullif(trim(p_client_phone),''),
    nullif(trim(p_channel),''),p_due_date,v_total,nullif(trim(p_notes),''),
    v_subtotal,v_discount,v_delivery,'pending')
  returning id into v_sale;

  v_factor := case when v_subtotal > 0 then (v_subtotal-v_discount)/v_subtotal else 1 end;
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_product_id := v_item->>'product_id';
    v_qty := (v_item->>'quantity')::integer;
    v_line := round(v_qty*(v_item->>'unit_price_usd')::numeric*v_factor,2);
    insert into public.platform_sale_items
      (sale_id,product_id,product_name,quantity,unit_price_usd,line_total_usd)
    values(v_sale,v_product_id,trim(v_item->>'product_name'),v_qty,
      round((v_item->>'unit_price_usd')::numeric*v_factor,2),v_line);
    update public.platform_inventory set stock=stock-v_qty,updated_by=v_user,updated_at=now()
      where id=v_product_id;
    insert into public.platform_stock_movements
      (product_id,movement_type,quantity,stock_before,stock_after,sale_id,recorded_by)
    select v_product_id,'sale',-v_qty,stock+v_qty,stock,v_sale,v_user
      from public.platform_inventory where id=v_product_id;
  end loop;

  if p_initial_payment is not null then
    v_paid := round((p_initial_payment->>'amount_usd')::numeric,2);
    if v_paid <= 0 or v_paid > v_total then
      raise exception 'Abono inicial inválido' using errcode='22023';
    end if;
    insert into public.platform_payments
      (sale_id,recorded_by,amount_usd,payment_method,amount_bs,exchange_rate,reference)
    values(v_sale,v_user,v_paid,nullif(trim(p_initial_payment->>'payment_method'),''),
      nullif(p_initial_payment->>'amount_bs','')::numeric,
      nullif(p_initial_payment->>'exchange_rate','')::numeric,
      nullif(trim(p_initial_payment->>'reference'),''));
    update public.platform_sales set payment_status=
      case when v_paid >= v_total then 'paid' else 'partial' end where id=v_sale;
  end if;
  return v_sale;
end;
$$;

revoke all on function public.platform_inventory_upsert(text,text,text,integer,numeric,numeric,text) from public,anon;
revoke all on function public.platform_restock_inventory(text,integer,text) from public,anon;
revoke all on function public.platform_create_sale_v2(text,text,text,date,text,jsonb,numeric,numeric,jsonb) from public,anon;
grant execute on function public.platform_inventory_upsert(text,text,text,integer,numeric,numeric,text) to authenticated;
grant execute on function public.platform_restock_inventory(text,integer,text) to authenticated;
grant execute on function public.platform_create_sale_v2(text,text,text,date,text,jsonb,numeric,numeric,jsonb) to authenticated;
