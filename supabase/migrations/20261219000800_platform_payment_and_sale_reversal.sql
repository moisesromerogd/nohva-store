-- Nohva Platform: keep payment status consistent and restore stock on sale deletion.

create or replace function public.platform_add_payment(
  p_sale_id uuid,
  p_amount_usd numeric,
  p_payment_method text,
  p_amount_bs numeric default null,
  p_exchange_rate numeric default null,
  p_reference text default null
)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_seller uuid;
  v_total numeric(12,2);
  v_paid numeric(12,2);
  v_payment uuid;
begin
  if v_user is null or public.platform_role() not in ('owner','superadmin','employee') then
    raise exception 'No autorizado' using errcode='42501';
  end if;
  select seller_id,total_usd into v_seller,v_total
    from public.platform_sales where id=p_sale_id for update;
  if not found then raise exception 'Venta no encontrada' using errcode='P0002'; end if;
  if not public.platform_is_owner() and v_seller<>v_user then
    raise exception 'No autorizado para registrar abonos en esta venta' using errcode='42501';
  end if;
  select coalesce(sum(amount_usd),0) into v_paid
    from public.platform_payments where sale_id=p_sale_id;
  if p_amount_usd is null or p_amount_usd<=0 or round(v_paid+p_amount_usd,2)>v_total then
    raise exception 'El abono supera el saldo pendiente o es inválido' using errcode='22023';
  end if;
  insert into public.platform_payments
    (sale_id,recorded_by,amount_usd,payment_method,amount_bs,exchange_rate,reference)
  values(p_sale_id,v_user,round(p_amount_usd,2),nullif(trim(p_payment_method),''),
    p_amount_bs,p_exchange_rate,nullif(trim(p_reference),''))
  returning id into v_payment;
  update public.platform_sales set payment_status=
    case when round(v_paid+p_amount_usd,2)>=v_total then 'paid' else 'partial' end
    where id=p_sale_id;
  return v_payment;
end;
$$;

create or replace function public.platform_delete_sale(p_sale_id uuid)
returns boolean
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_item record;
  v_stock integer;
begin
  if auth.uid() is null or not public.platform_is_owner() then
    raise exception 'Solo un propietario puede eliminar ventas' using errcode='42501';
  end if;
  perform 1 from public.platform_sales where id=p_sale_id for update;
  if not found then raise exception 'Venta no encontrada' using errcode='P0002'; end if;

  for v_item in
    select product_id, sum(quantity)::integer as quantity
    from public.platform_sale_items
    where sale_id=p_sale_id and product_id is not null
    group by product_id
  loop
    select stock into v_stock from public.platform_inventory
      where id=v_item.product_id for update;
    if found then
      update public.platform_inventory
        set stock=stock+v_item.quantity,updated_by=auth.uid(),updated_at=now()
        where id=v_item.product_id;
      insert into public.platform_stock_movements
        (product_id,movement_type,quantity,stock_before,stock_after,sale_id,reason,recorded_by)
      values(v_item.product_id,'return',v_item.quantity,v_stock,
        v_stock+v_item.quantity,p_sale_id,'Reverso por eliminación de venta',auth.uid());
    end if;
  end loop;

  delete from public.platform_sales where id=p_sale_id;
  return true;
end;
$$;

revoke all on function public.platform_add_payment(uuid,numeric,text,numeric,numeric,text) from public,anon;
revoke all on function public.platform_delete_sale(uuid) from public,anon;
grant execute on function public.platform_add_payment(uuid,numeric,text,numeric,numeric,text) to authenticated;
grant execute on function public.platform_delete_sale(uuid) to authenticated;
