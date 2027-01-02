
alter table public.builder_profiles
  add column if not exists tools text[] default '{}';
