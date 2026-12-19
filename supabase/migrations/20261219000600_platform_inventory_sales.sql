-- Nohva Platform: cloud inventory and atomic sale creation.
-- Additive only; leaves public catalog tables and existing test data untouched.
create table if not exists public.platform_products(
 id text primary key,name text not null,category text not null,
 price_usd numeric(12,2) not null default 0 check(price_usd>=0),
 stock integer not null default 0 check(stock>=0),image_url text,
 created_on date not null default current_date,active boolean not null default true,
 created_by uuid not null default auth.uid() references auth.users(id),updated_at timestamptz not null default now()
);
create table if not exists public.platform_product_costs(
 product_id text primary key references public.platform_products(id) on delete cascade,
 cost_usd numeric(12,2) not null default 0 check(cost_usd>=0),updated_at timestamptz not null default now()
);
create table if not exists public.platform_inventory_movements(
 id uuid primary key default gen_random_uuid(),product_id text not null references public.platform_products(id),
 movement_type text not null check(movement_type in('opening','restock','sale','sale_reversal','adjustment')),
 quantity integer not null check(quantity<>0),stock_after integer not null check(stock_after>=0),
 note text,reference_id uuid,created_by uuid not null default auth.uid() references auth.users(id),created_at timestamptz not null default now()
);
alter table public.platform_sales add column if not exists discount_usd numeric(12,2) not null default 0,
 add column if not exists delivery_usd numeric(12,2) not null default 0,
 add column if not exists payment_method text,add column if not exists status text not null default 'Concretado',
 add column if not exists source text;
alter table public.platform_sale_items add column if not exists line_total_usd numeric(12,2);
update public.platform_sale_items set line_total_usd=round(quantity*unit_price_usd,2) where line_total_usd is null;
alter table public.platform_sale_items alter column line_total_usd set default 0,alter column line_total_usd set not null;
create index if not exists platform_products_active_name_idx on public.platform_products(active,name);
create index if not exists platform_inventory_movements_product_date_idx on public.platform_inventory_movements(product_id,created_at desc);
alter table public.platform_products enable row level security;
alter table public.platform_product_costs enable row level security;
alter table public.platform_inventory_movements enable row level security;
drop policy if exists platform_products_active_read on public.platform_products;
create policy platform_products_active_read on public.platform_products for select to authenticated using(exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.active));
drop policy if exists platform_products_owner_insert on public.platform_products;
create policy platform_products_owner_insert on public.platform_products for insert to authenticated with check(public.platform_is_owner() and created_by=auth.uid());
drop policy if exists platform_products_owner_update on public.platform_products;
create policy platform_products_owner_update on public.platform_products for update to authenticated using(public.platform_is_owner()) with check(public.platform_is_owner());
drop policy if exists platform_products_owner_delete on public.platform_products;
create policy platform_products_owner_delete on public.platform_products for delete to authenticated using(public.platform_is_owner());
drop policy if exists platform_product_costs_owner_all on public.platform_product_costs;
create policy platform_product_costs_owner_all on public.platform_product_costs for all to authenticated using(public.platform_is_owner()) with check(public.platform_is_owner());
drop policy if exists platform_inventory_movements_owner_read on public.platform_inventory_movements;
create policy platform_inventory_movements_owner_read on public.platform_inventory_movements for select to authenticated using(public.platform_is_owner());
grant select,insert,update,delete on public.platform_products to authenticated;
grant select,insert,update,delete on public.platform_product_costs to authenticated;
grant select on public.platform_inventory_movements to authenticated;

create or replace function public.platform_save_product(p_id text,p_name text,p_category text,p_cost_usd numeric,p_price_usd numeric,p_stock integer,p_image_url text,p_created_on date)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare old_stock integer; delta integer;
begin
 if not public.platform_is_owner() then raise exception 'No autorizado' using errcode='42501'; end if;
 if nullif(trim(p_id),'') is null or nullif(trim(p_name),'') is null or nullif(trim(p_category),'') is null or p_cost_usd<0 or p_price_usd<0 or p_stock<0 then raise exception 'Datos de producto inválidos' using errcode='22023'; end if;
 select stock into old_stock from public.platform_products where id=p_id for update;
 if found then
  update public.platform_products set name=trim(p_name),category=trim(p_category),price_usd=p_price_usd,stock=p_stock,image_url=nullif(trim(p_image_url),''),created_on=coalesce(p_created_on,current_date),updated_at=now() where id=p_id;
  delta:=p_stock-old_stock;
  if delta<>0 then insert into public.platform_inventory_movements(product_id,movement_type,quantity,stock_after,note) values(p_id,'adjustment',delta,p_stock,'Ajuste manual'); end if;
 else
  insert into public.platform_products(id,name,category,price_usd,stock,image_url,created_on,created_by) values(trim(p_id),trim(p_name),trim(p_category),p_price_usd,p_stock,nullif(trim(p_image_url),''),coalesce(p_created_on,current_date),auth.uid());
  if p_stock>0 then insert into public.platform_inventory_movements(product_id,movement_type,quantity,stock_after,note) values(p_id,'opening',p_stock,p_stock,'Existencia inicial'); end if;
 end if;
 insert into public.platform_product_costs(product_id,cost_usd) values(trim(p_id),p_cost_usd) on conflict(product_id) do update set cost_usd=excluded.cost_usd,updated_at=now();
end;$$;
create or replace function public.platform_restock_product(p_product_id text,p_quantity integer,p_note text default null)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare new_stock integer;
begin
 if not public.platform_is_owner() or p_quantity<=0 then raise exception 'No autorizado o cantidad inválida' using errcode='42501'; end if;
 update public.platform_products set stock=stock+p_quantity,updated_at=now() where id=p_product_id and active returning stock into new_stock;
 if not found then raise exception 'Producto no encontrado'; end if;
 insert into public.platform_inventory_movements(product_id,movement_type,quantity,stock_after,note) values(p_product_id,'restock',p_quantity,new_stock,nullif(trim(p_note),'')); return new_stock;
end;$$;

create or replace function public.platform_create_sale(p_client_name text,p_client_phone text,p_channel text,p_due_date date,p_notes text,p_items jsonb,p_initial_payment jsonb default null,p_discount_usd numeric default 0,p_delivery_usd numeric default 0,p_payment_method text default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); sid uuid; sub numeric(12,2); total numeric(12,2); paid numeric(12,2):=0; item jsonb; pid text; qty integer; avail integer;
begin
 if u is null or public.platform_role() not in('owner','superadmin','employee') then raise exception 'No autorizado' using errcode='42501'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 then raise exception 'La venta requiere productos' using errcode='22023'; end if;
 if coalesce(p_discount_usd,0)<0 or coalesce(p_delivery_usd,0)<0 then raise exception 'Descuento o delivery inválido'; end if;
 select round(sum((x->>'quantity')::integer*(x->>'unit_price_usd')::numeric),2) into sub from jsonb_array_elements(p_items)x;
 if sub is null or sub<=0 or p_discount_usd>sub then raise exception 'Total o descuento inválido'; end if;
 total:=round(sub-coalesce(p_discount_usd,0)+coalesce(p_delivery_usd,0),2);
 if total<=0 then raise exception 'El total debe ser mayor que cero'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  pid:=nullif(item->>'product_id',''); qty:=(item->>'quantity')::integer;
  if pid is null or qty<=0 or (item->>'unit_price_usd')::numeric<0 then raise exception 'Producto/cantidad inválida'; end if;
  select stock into avail from public.platform_products where id=pid and active for update;
  if not found then raise exception 'Producto no disponible: %',pid; end if;
  if avail<qty then raise exception 'Stock insuficiente para % (disponible %)',item->>'product_name',avail; end if;
 end loop;
 insert into public.platform_sales(seller_id,client_name,client_phone,channel,due_date,total_usd,notes,discount_usd,delivery_usd,payment_method,status)
 values(u,nullif(trim(p_client_name),''),nullif(trim(p_client_phone),''),nullif(trim(p_channel),''),p_due_date,total,nullif(trim(p_notes),''),coalesce(p_discount_usd,0),coalesce(p_delivery_usd,0),nullif(trim(p_payment_method),''),'Pendiente') returning id into sid;
 for item in select value from jsonb_array_elements(p_items) loop
  pid:=item->>'product_id';qty:=(item->>'quantity')::integer;
  insert into public.platform_sale_items(sale_id,product_id,product_name,quantity,unit_price_usd,line_total_usd) values(sid,pid,trim(item->>'product_name'),qty,(item->>'unit_price_usd')::numeric,round(qty*(item->>'unit_price_usd')::numeric,2));
  update public.platform_products set stock=stock-qty,updated_at=now() where id=pid returning stock into avail;
  insert into public.platform_inventory_movements(product_id,movement_type,quantity,stock_after,reference_id,note) values(pid,'sale',-qty,avail,sid,'Venta registrada');
 end loop;
 if p_initial_payment is not null then
  paid:=round((p_initial_payment->>'amount_usd')::numeric,2);
  if paid<=0 or paid>total then raise exception 'Abono inicial inválido'; end if;
  insert into public.platform_payments(sale_id,recorded_by,amount_usd,payment_method,amount_bs,exchange_rate,reference)
  values(sid,u,paid,coalesce(nullif(trim(p_initial_payment->>'payment_method'),''),'No especificado'),nullif(p_initial_payment->>'amount_bs','')::numeric,nullif(p_initial_payment->>'exchange_rate','')::numeric,nullif(trim(p_initial_payment->>'reference'),''));
 end if;
 update public.platform_sales set status=case when paid>=total then 'Concretado' else 'Pendiente' end where id=sid;
 return sid;
end;$$;
drop policy if exists platform_sales_read_owner_or_seller on public.platform_sales;
create policy platform_sales_read_owner_or_seller on public.platform_sales for select to authenticated using(public.platform_is_owner() or seller_id=auth.uid());
revoke all on function public.platform_save_product(text,text,text,numeric,numeric,integer,text,date) from public,anon;
revoke all on function public.platform_restock_product(text,integer,text) from public,anon;
revoke all on function public.platform_create_sale(text,text,text,date,text,jsonb,jsonb,numeric,numeric,text) from public,anon;
grant execute on function public.platform_save_product(text,text,text,numeric,numeric,integer,text,date) to authenticated;
grant execute on function public.platform_restock_product(text,integer,text) to authenticated;
grant execute on function public.platform_create_sale(text,text,text,date,text,jsonb,jsonb,numeric,numeric,text) to authenticated;
comment on table public.platform_product_costs is 'Costos privados visibles solo a owners y superadmin.';
