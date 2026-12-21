create table public.profile_colors (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  badge text check (badge in ('gem','moon','flame','sparkles')),
  nickname text check (nickname ~ '^#[0-9A-Fa-f]{6}$'),
  card text check (card ~ '^#[0-9A-Fa-f]{6}$')
);
alter table public.profile_colors enable row level security;
grant select on public.profile_colors to anon, authenticated;
grant insert, update, delete on public.profile_colors to authenticated;
create policy colors_visible on public.profile_colors for select using (true);
create policy colors_owner on public.profile_colors for all to authenticated
  using (auth.uid() = profile_id) with check (auth.uid() = profile_id);
