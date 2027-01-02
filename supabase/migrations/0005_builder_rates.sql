
alter table public.builder_profiles
  add column if not exists rates jsonb default '{}'::jsonb;
