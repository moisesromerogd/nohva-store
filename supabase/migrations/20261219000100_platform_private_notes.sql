-- Private shared notes for the two Nohva owners.
-- Access is granted only to active profiles whose role is owner.
create table if not exists public.platform_private_notes (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  body text not null default '',
  color text not null default 'yellow'
    check (color in ('yellow','pink','blue','green','purple','orange')),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists platform_private_notes_updated_idx
  on public.platform_private_notes(updated_at desc);

create or replace function public.platform_private_notes_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists platform_private_notes_touch on public.platform_private_notes;
create trigger platform_private_notes_touch
before update on public.platform_private_notes
for each row execute function public.platform_private_notes_touch_updated_at();

alter table public.platform_private_notes enable row level security;

drop policy if exists platform_private_notes_owner_select on public.platform_private_notes;
create policy platform_private_notes_owner_select
on public.platform_private_notes for select to authenticated
using (exists (
  select 1 from public.platform_profiles p
  where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
));

drop policy if exists platform_private_notes_owner_insert on public.platform_private_notes;
create policy platform_private_notes_owner_insert
on public.platform_private_notes for insert to authenticated
with check (
  created_by = auth.uid() and exists (
    select 1 from public.platform_profiles p
    where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
  )
);

drop policy if exists platform_private_notes_owner_update on public.platform_private_notes;
create policy platform_private_notes_owner_update
on public.platform_private_notes for update to authenticated
using (exists (
  select 1 from public.platform_profiles p
  where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
))
with check (exists (
  select 1 from public.platform_profiles p
  where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
));

drop policy if exists platform_private_notes_owner_delete on public.platform_private_notes;
create policy platform_private_notes_owner_delete
on public.platform_private_notes for delete to authenticated
using (exists (
  select 1 from public.platform_profiles p
  where p.user_id = auth.uid() and p.role = 'owner' and p.active = true
));

grant select, insert, update, delete on public.platform_private_notes to authenticated;
