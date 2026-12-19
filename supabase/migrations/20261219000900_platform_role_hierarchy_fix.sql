-- Correct role hierarchy used by all platform RPCs and RLS policies.
alter table public.platform_profiles drop constraint if exists platform_profiles_role_check;
alter table public.platform_profiles
  add constraint platform_profiles_role_check
  check (role in ('owner','employee','superadmin'));

create or replace function public.platform_role()
returns text
language sql stable security definer
set search_path = public, pg_temp
as $$
  select p.role from public.platform_profiles p
  where p.user_id=auth.uid() and p.active=true limit 1;
$$;

create or replace function public.platform_is_owner()
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.platform_role() in ('owner','superadmin'),false);
$$;

revoke all on function public.platform_role() from public,anon;
revoke all on function public.platform_is_owner() from public,anon;
grant execute on function public.platform_role() to authenticated;
grant execute on function public.platform_is_owner() to authenticated;

-- Superadmin is the only account allowed to administer team membership.
-- The profile policies and team RPCs remain responsible for enforcing this boundary.
