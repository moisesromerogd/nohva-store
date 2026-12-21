-- Nohva Platform: safe transactional sale editing.
-- Preserves payment history and adjusts inventory atomically.
create or replace function public.platform_update_sale(
  p_sale_id uuid,
  p_client_name text,
  p_client_phone text,
  p_channel text,
  p_due_date date,
  p_discount_usd numeric,
  p_delivery_usd numeric,
  p_items jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_role text := public.platform_role();
  v_sale public.platform_sales%rowtype;
  v_paid numeric(12,2);
  v_subtotal numeric(12,2);
  v_total numeric(12,2);
  v_product_id text;
  v_stock integer;
  v_old_qty integer;
  v_new_qty integer;
  v_after integer;
  v_item jsonb;
begin
  if v_user is null or v_role not in ('owner','superadmin','employee') then
    raise exception 'No autorizado para editar ventas' using errcode='42501';
  end if;

  select * into v_sale
  from public.platform_sales
  where id = p_sale_id
    and (public.platform_is_owner() or seller_id = v_user)
  for update;

  if not found then
    raise exception 'Venta no encontrada o no tienes permiso para editarla' using errcode='42501';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta debe incluir al menos un producto' using errcode='22023';
  end if;
  if coalesce(p_discount_usd,0) < 0 or coalesce(p_delivery_usd,0) < 0 then
    raise exception 'Descuento o delivery inválido' using errcode='22023';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if nullif(trim(v_item->>'product_name'),'') is null
       or coalesce((v_item->>'quantity')::integer,0) <= 0
       or coalesce((v_item->>'unit_price_usd')::numeric,-1) < 0 then
      raise exception 'Hay productos, cantidades o precios inválidos' using errcode='22023';
    end if;
  end loop;

  select round(sum((x->>'quantity')::integer * (x->>'unit_price_usd')::numeric),2)
    into v_subtotal
  from jsonb_array_elements(p_items) x;

  if v_subtotal is null or p_discount_usd > v_subtotal then
    raise exception 'El descuento no puede superar el subtotal' using errcode='22023';
  end if;
  v_total := round(v_subtotal - coalesce(p_discount_usd,0) + coalesce(p_delivery_usd,0),2);

  select coalesce(round(sum(amount_usd),2),0)
    into v_paid
  from public.platform_payments
  where sale_id = p_sale_id;

  if v_total < v_paid then
    raise exception 'El total no puede ser menor a lo que ya se ha cobrado' using errcode='22023';
  end if;

  -- Lock affected inventory rows in stable order and apply only the quantity delta.
  for v_product_id in
    select product_id
    from (
      select product_id from public.platform_sale_items
      where sale_id = p_sale_id and product_id is not null
      union
      select nullif(value->>'product_id','') from jsonb_array_elements(p_items) value
      where nullif(value->>'product_id','') is not null
    ) affected
    order by product_id
  loop
    select stock into v_stock
    from public.platform_inventory
    where id = v_product_id
    for update;

    if not found then
      raise exception 'No se encontró el producto de inventario %', v_product_id using errcode='P0002';
    end if;

    select coalesce(sum(quantity),0)::integer into v_old_qty
    from public.platform_sale_items
    where sale_id = p_sale_id and product_id = v_product_id;

    select coalesce(sum((value->>'quantity')::integer),0)::integer into v_new_qty
    from jsonb_array_elements(p_items) value
    where nullif(value->>'product_id','') = v_product_id;

    v_after := v_stock + v_old_qty - v_new_qty;
    if v_after < 0 then
      raise exception 'Stock insuficiente para %; disponible para esta edición: %',
        v_product_id, v_stock + v_old_qty using errcode='22023';
    end if;

    if v_after <> v_stock then
      update public.platform_inventory
      set stock = v_after, updated_by = v_user, updated_at = now()
      where id = v_product_id;

      insert into public.platform_stock_movements
        (product_id,movement_type,quantity,stock_before,stock_after,sale_id,reason,recorded_by)
      values
        (v_product_id,'adjustment',v_after-v_stock,v_stock,v_after,p_sale_id,
         'Ajuste automático por edición de venta',v_user);
    end if;
  end loop;

  delete from public.platform_sale_items where sale_id = p_sale_id;

  insert into public.platform_sale_items
    (sale_id,product_id,product_name,quantity,unit_price_usd,line_total_usd)
  select
    p_sale_id,
    nullif(value->>'product_id',''),
    trim(value->>'product_name'),
    (value->>'quantity')::integer,
    round((value->>'unit_price_usd')::numeric,2),
    round((value->>'quantity')::integer * (value->>'unit_price_usd')::numeric,2)
  from jsonb_array_elements(p_items);

  update public.platform_sales
  set client_name = nullif(trim(p_client_name),''),
      client_phone = nullif(trim(p_client_phone),''),
      channel = nullif(trim(p_channel),''),
      due_date = case when v_total > v_paid then p_due_date else null end,
      subtotal_usd = v_subtotal,
      discount_usd = round(coalesce(p_discount_usd,0),2),
      delivery_usd = round(coalesce(p_delivery_usd,0),2),
      total_usd = v_total,
      payment_status = case when v_paid >= v_total then 'paid'
                            when v_paid > 0 then 'partial'
                            else 'pending' end
  where id = p_sale_id;

  return true;
end;
$$;

revoke all on function public.platform_update_sale(uuid,text,text,text,date,numeric,numeric,jsonb) from public, anon;
grant execute on function public.platform_update_sale(uuid,text,text,text,date,numeric,numeric,jsonb) to authenticated;
