
create extension if not exists "pgcrypto";

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  builder_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, builder_id)
);

create index if not exists favorites_user_idx
  on public.favorites (user_id, created_at desc);

alter table public.favorites enable row level security;

drop policy if exists "owner reads own favorites" on public.favorites;
create policy "owner reads own favorites"
  on public.favorites for select
  using (user_id = auth.uid());

drop policy if exists "owner adds own favorites" on public.favorites;
create policy "owner adds own favorites"
  on public.favorites for insert
  with check (user_id = auth.uid());

drop policy if exists "owner deletes own favorites" on public.favorites;
create policy "owner deletes own favorites"
  on public.favorites for delete
  using (user_id = auth.uid());

notify pgrst, 'reload schema';
