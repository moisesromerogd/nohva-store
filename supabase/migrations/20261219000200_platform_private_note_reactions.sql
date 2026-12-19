alter table public.platform_private_notes
  add column if not exists reactions jsonb not null default '{}'::jsonb;
