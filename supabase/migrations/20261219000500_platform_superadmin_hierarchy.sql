-- Nohva Platform: explicit superadmin hierarchy.
-- Moises is the only superadmin; Shannon remains owner.
-- Additive and limited to platform_profiles plus existing Nohva-owned policies.

alter table public.platform_profiles
  drop constraint if exists platform_profiles_role_check;

alter table public.platform_profiles
  add constraint platform_profiles_role_check
  check (role in ('superadmin','owner','employee'));

-- Promote only the confirmed Moises Auth account, and preserve Shannon as owner.
update public.platform_profiles p
set role = 'superadmin', active = true
from auth.users u
where p.user_id = u.id
  and u.id = '1bacb0d6-a932-4e43-8989-6ce491a50173'::uuid
  and lower(coalesce(u.email,'')) = 'moises@nohvastore.com';

update public.platform_profiles p
set role = 'owner', active = true
from auth.users u
where p.user_id = u.id
  and u.id = '877b1632-45c9-4035-85f7-f59e952ea78e'::uuid
  and lower(coalesce(u.email,'')) = 'shannon@nohvastore.com';

create or replace function public.platform_is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.platform_role() = 'superadmin', false);
$$;

-- Keep owner capabilities for both owner and superadmin.
create or replace function public.platform_is_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.platform_role() in ('owner','superadmin'), false);
$$;

revoke all on function public.platform_is_superadmin() from public, anon;
grant execute on function public.platform_is_superadmin() to authenticated;

-- Existing owner policies now also recognize superadmin through the helper.
drop policy if exists platform_private_notes_owner_select on public.platform_private_notes;
create policy platform_private_notes_owner_select
on public.platform_private_notes for select to authenticated
using (public.platform_is_owner());

drop policy if exists platform_private_notes_owner_insert on public.platform_private_notes;
create policy platform_private_notes_owner_insert
on public.platform_private_notes for insert to authenticated
with check (created_by = auth.uid() and public.platform_is_owner());

drop policy if exists platform_private_notes_owner_update on public.platform_private_notes;
create policy platform_private_notes_owner_update
on public.platform_private_notes for update to authenticated
using (public.platform_is_owner())
with check (public.platform_is_owner());

drop policy if exists platform_private_notes_owner_delete on public.platform_private_notes;
create policy platform_private_notes_owner_delete
on public.platform_private_notes for delete to authenticated
using (public.platform_is_owner());

drop policy if exists platform_product_images_owner_insert on public.platform_product_images;
create policy platform_product_images_owner_insert
on public.platform_product_images for insert to authenticated
with check (uploaded_by = auth.uid() and public.platform_is_owner());

drop policy if exists platform_product_images_owner_update on public.platform_product_images;
create policy platform_product_images_owner_update
on public.platform_product_images for update to authenticated
using (public.platform_is_owner()) with check (public.platform_is_owner());

drop policy if exists platform_product_images_owner_delete on public.platform_product_images;
create policy platform_product_images_owner_delete
on public.platform_product_images for delete to authenticated
using (public.platform_is_owner());

drop policy if exists nohva_product_images_owner_insert on storage.objects;
create policy nohva_product_images_owner_insert
on storage.objects for insert to authenticated
with check (bucket_id = 'nohva-product-images' and public.platform_is_owner());

drop policy if exists nohva_product_images_owner_update on storage.objects;
create policy nohva_product_images_owner_update
on storage.objects for update to authenticated
using (bucket_id = 'nohva-product-images' and public.platform_is_owner())
with check (bucket_id = 'nohva-product-images' and public.platform_is_owner());

drop policy if exists nohva_product_images_owner_delete on storage.objects;
create policy nohva_product_images_owner_delete
on storage.objects for delete to authenticated
using (bucket_id = 'nohva-product-images' and public.platform_is_owner());

comment on function public.platform_is_superadmin() is 'True only for the active Nohva superadmin profile.';

-- Payment-account management is available to owners and the superadmin.
drop policy if exists platform_payment_accounts_owner_insert on public.platform_payment_accounts;
create policy platform_payment_accounts_owner_insert on public.platform_payment_accounts
 for insert to authenticated with check (created_by = auth.uid() and public.platform_is_owner());

drop policy if exists platform_payment_accounts_owner_update on public.platform_payment_accounts;
create policy platform_payment_accounts_owner_update on public.platform_payment_accounts
 for update to authenticated using (public.platform_is_owner())
 with check (public.platform_is_owner());

drop policy if exists platform_payment_accounts_owner_delete on public.platform_payment_accounts;
create policy platform_payment_accounts_owner_delete on public.platform_payment_accounts
 for delete to authenticated using (public.platform_is_owner());

create or replace function public.platform_set_default_payment_account(p_account_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
 if not public.platform_is_owner() then
  raise exception 'Only active owners can change the default payment account';
 end if;
 if not exists(select 1 from public.platform_payment_accounts where id=p_account_id) then
  raise exception 'Payment account not found';
 end if;
 update public.platform_payment_accounts set is_default=false where is_default=true;
 update public.platform_payment_accounts set is_default=true where id=p_account_id;
end; $$;
revoke all on function public.platform_set_default_payment_account(uuid) from public, anon;
grant execute on function public.platform_set_default_payment_account(uuid) to authenticated;
