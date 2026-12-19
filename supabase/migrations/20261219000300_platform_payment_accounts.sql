-- Shared payment accounts for Nohva Platform.
create table if not exists public.platform_payment_accounts (
 id uuid primary key default gen_random_uuid(),
 label text not null,
 account_type text not null check (account_type in ('pago_movil','transferencia')),
 details jsonb not null default '{}'::jsonb,
 is_default boolean not null default false,
 created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create unique index if not exists platform_payment_accounts_one_default
 on public.platform_payment_accounts ((is_default)) where is_default = true;
create or replace function public.platform_payment_accounts_touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists platform_payment_accounts_touch on public.platform_payment_accounts;
create trigger platform_payment_accounts_touch before update on public.platform_payment_accounts
for each row execute function public.platform_payment_accounts_touch_updated_at();
alter table public.platform_payment_accounts enable row level security;
drop policy if exists platform_payment_accounts_active_read on public.platform_payment_accounts;
create policy platform_payment_accounts_active_read on public.platform_payment_accounts
 for select to authenticated using (exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.active=true));
drop policy if exists platform_payment_accounts_owner_insert on public.platform_payment_accounts;
create policy platform_payment_accounts_owner_insert on public.platform_payment_accounts
 for insert to authenticated with check (created_by=auth.uid() and exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.role='owner' and p.active=true));
drop policy if exists platform_payment_accounts_owner_update on public.platform_payment_accounts;
create policy platform_payment_accounts_owner_update on public.platform_payment_accounts
 for update to authenticated using (exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.role='owner' and p.active=true))
 with check (exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.role='owner' and p.active=true));
drop policy if exists platform_payment_accounts_owner_delete on public.platform_payment_accounts;
create policy platform_payment_accounts_owner_delete on public.platform_payment_accounts
 for delete to authenticated using (exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.role='owner' and p.active=true));
grant select,insert,update,delete on public.platform_payment_accounts to authenticated;
create or replace function public.platform_set_default_payment_account(p_account_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 if not exists(select 1 from public.platform_profiles p where p.user_id=auth.uid() and p.role='owner' and p.active=true) then
  raise exception 'Only active owners can change the default payment account';
 end if;
 if not exists(select 1 from public.platform_payment_accounts where id=p_account_id) then raise exception 'Payment account not found'; end if;
 update public.platform_payment_accounts set is_default=false where is_default=true;
 update public.platform_payment_accounts set is_default=true where id=p_account_id;
end; $$;
revoke all on function public.platform_set_default_payment_account(uuid) from public;
grant execute on function public.platform_set_default_payment_account(uuid) to authenticated;
