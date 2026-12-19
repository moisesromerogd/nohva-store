-- Nohva Platform: controlled stock adjustment and product archival.
create or replace function public.platform_adjust_inventory_stock(
  p_product_id text, p_new_stock integer, p_reason text default 'Ajuste manual'
)
returns integer
language plpgsql security definer
set search_path=public,pg_temp
as $$
declare v_before integer; v_delta integer;
begin
  if auth.uid() is null or not public.platform_is_owner() then
    raise exception 'Solo propietarios pueden ajustar existencias' using errcode='42501';
  end if;
  if p_new_stock is null or p_new_stock < 0 then
    raise exception 'Stock inválido' using errcode='22023';
  end if;
  select stock into v_before from public.platform_inventory
    where id=p_product_id and active=true for update;
  if not found then raise exception 'Producto no encontrado' using errcode='P0002'; end if;
  v_delta:=p_new_stock-v_before;
  if v_delta<>0 then
    update public.platform_inventory set stock=p_new_stock,updated_by=auth.uid(),updated_at=now()
      where id=p_product_id;
    insert into public.platform_stock_movements
      (product_id,movement_type,quantity,stock_before,stock_after,reason,recorded_by)
    values(p_product_id,'adjustment',v_delta,v_before,p_new_stock,
      nullif(trim(p_reason),''),auth.uid());
  end if;
  return p_new_stock;
end;
$$;

create or replace function public.platform_archive_inventory_product(p_product_id text)
returns boolean
language plpgsql security definer
set search_path=public,pg_temp
as $$
begin
  if auth.uid() is null or not public.platform_is_owner() then
    raise exception 'Solo propietarios pueden archivar productos' using errcode='42501';
  end if;
  update public.platform_inventory set active=false,updated_by=auth.uid(),updated_at=now()
   where id=p_product_id and active=true;
  if not found then raise exception 'Producto no encontrado' using errcode='P0002'; end if;
  return true;
end;
$$;

revoke all on function public.platform_adjust_inventory_stock(text,integer,text) from public,anon;
revoke all on function public.platform_archive_inventory_product(text) from public,anon;
grant execute on function public.platform_adjust_inventory_stock(text,integer,text) to authenticated;
grant execute on function public.platform_archive_inventory_product(text) to authenticated;

-- Moisés is the sole superadmin. Shannon remains an owner.
update public.platform_profiles set role='superadmin',active=true
where user_id='1bacb0d6-a932-4e43-8989-6ce491a50173'::uuid;
update public.platform_profiles set role='owner',active=true
where user_id='877b1632-45c9-4035-85f7-f59e952ea78e'::uuid;
