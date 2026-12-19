-- Nohva Platform: centralized inventory and operational sales fields.
-- Additive only: does not modify catalog tables or copy localStorage demo records.
-- Apply only after review; existing platform_sales/items/payments are retained.

create table if not exists public.platform_inventory (
  id text primary key,
  name text not null,
  category text not null default '',
  stock integer not null default 0 check (stock >= 0),
  sale_price_usd numeric(12,2) not null default 0 check (sale_price_usd >= 0),
  image_url text,
  gallery jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_by uuid not null default auth.uid() references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Costs are deliberately isolated in a table that employees cannot read.
create table if not exists public.platform_inventory_costs (
  product_id text primary key references public.platform_inventory(id) on delete cascade,
  cost_usd numeric(12,2) not null default 0 check (cost_usd >= 0),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.platform_inventory(id),
  movement_type text not null check (movement_type in ('restock','sale','adjustment','return')),
  quantity integer not null check (quantity <> 0),
  stock_before integer not null check (stock_before >= 0),
  stock_after integer not null check (stock_after >= 0),
  sale_id uuid references public.platform_sales(id) on delete set null,
  reason text,
  recorded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.platform_sales
  add column if not exists subtotal_usd numeric(12,2) not null default 0,
  add column if not exists discount_usd numeric(12,2) not null default 0,
  add column if not exists delivery_usd numeric(12,2) not null default 0,
  add column if not exists payment_status text not null default 'pending'
    check (payment_status in ('pending','partial','paid'));

alter table public.platform_sale_items
  add column if not exists line_total_usd numeric(12,2);

update public.platform_sales
set subtotal_usd = total_usd
where subtotal_usd = 0 and total_usd > 0;

update public.platform_sale_items
set line_total_usd = round(quantity * unit_price_usd, 2)
where line_total_usd is null;

create index if not exists platform_inventory_active_name_idx
  on public.platform_inventory(active, name);
create index if not exists platform_stock_movements_product_date_idx
  on public.platform_stock_movements(product_id, created_at desc);

alter table public.platform_inventory enable row level security;
alter table public.platform_inventory_costs enable row level security;
alter table public.platform_stock_movements enable row level security;

drop policy if exists platform_inventory_read_active on public.platform_inventory;
create policy platform_inventory_read_active on public.platform_inventory
 for select to authenticated
 using (active = true and public.platform_role() in ('superadmin','owner','employee'));

drop policy if exists platform_inventory_owner_write on public.platform_inventory;
create policy platform_inventory_owner_write on public.platform_inventory
 for all to authenticated
 using (public.platform_is_owner())
 with check (public.platform_is_owner());

drop policy if exists platform_inventory_costs_owner_only on public.platform_inventory_costs;
create policy platform_inventory_costs_owner_only on public.platform_inventory_costs
 for all to authenticated
 using (public.platform_is_owner())
 with check (public.platform_is_owner());

drop policy if exists platform_stock_movements_read_owner_or_actor on public.platform_stock_movements;
create policy platform_stock_movements_read_owner_or_actor on public.platform_stock_movements
 for select to authenticated
 using (public.platform_is_owner() or recorded_by = auth.uid());

drop policy if exists platform_stock_movements_insert_owner on public.platform_stock_movements;
create policy platform_stock_movements_insert_owner on public.platform_stock_movements
 for insert to authenticated
 with check (public.platform_is_owner() and recorded_by = auth.uid());

-- No direct stock mutation by employees. Future sale/restock RPCs must update stock
-- and append movement rows in one transaction, with role and quantity validation.
revoke insert, update, delete on public.platform_inventory from anon, authenticated;
revoke all on public.platform_inventory_costs from anon, authenticated;
revoke insert, update, delete on public.platform_stock_movements from anon, authenticated;
grant select on public.platform_inventory to authenticated;
grant select on public.platform_inventory_costs to authenticated;
grant select on public.platform_stock_movements to authenticated;

comment on table public.platform_inventory is 'Canonical Nohva Platform inventory; independent of public catalog inventory.';
comment on table public.platform_inventory_costs is 'Owner-only product costs; never exposed to employee sessions.';
