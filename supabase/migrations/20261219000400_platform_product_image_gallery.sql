-- Nohva Platform: shared product image gallery.
-- Public image delivery for the catalog; only active owners can upload, edit or delete.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nohva-product-images',
  'nohva-product-images',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/avif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];

create table if not exists public.platform_product_images (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  storage_path text unique,
  source_url text,
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  uploaded_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  check ((storage_path is not null) <> (source_url is not null))
);

create index if not exists platform_product_images_product_order_idx
  on public.platform_product_images (product_id, sort_order, created_at);

create unique index if not exists platform_product_images_one_primary_per_product
  on public.platform_product_images (product_id)
  where is_primary = true;

alter table public.platform_product_images enable row level security;

drop policy if exists platform_product_images_active_read on public.platform_product_images;
create policy platform_product_images_active_read
on public.platform_product_images
for select to authenticated
using (
  exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.active = true
  )
);

drop policy if exists platform_product_images_owner_insert on public.platform_product_images;
create policy platform_product_images_owner_insert
on public.platform_product_images
for insert to authenticated
with check (
  uploaded_by = auth.uid()
  and exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);

drop policy if exists platform_product_images_owner_update on public.platform_product_images;
create policy platform_product_images_owner_update
on public.platform_product_images
for update to authenticated
using (
  exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
)
with check (
  exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);

drop policy if exists platform_product_images_owner_delete on public.platform_product_images;
create policy platform_product_images_owner_delete
on public.platform_product_images
for delete to authenticated
using (
  exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);

grant select, insert, update, delete on public.platform_product_images to authenticated;

drop policy if exists nohva_product_images_public_read on storage.objects;
create policy nohva_product_images_public_read
on storage.objects
for select to public
using (bucket_id = 'nohva-product-images');

drop policy if exists nohva_product_images_owner_insert on storage.objects;
create policy nohva_product_images_owner_insert
on storage.objects
for insert to authenticated
with check (
  bucket_id = 'nohva-product-images'
  and exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);

drop policy if exists nohva_product_images_owner_update on storage.objects;
create policy nohva_product_images_owner_update
on storage.objects
for update to authenticated
using (
  bucket_id = 'nohva-product-images'
  and exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
)
with check (
  bucket_id = 'nohva-product-images'
  and exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);

drop policy if exists nohva_product_images_owner_delete on storage.objects;
create policy nohva_product_images_owner_delete
on storage.objects
for delete to authenticated
using (
  bucket_id = 'nohva-product-images'
  and exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);
