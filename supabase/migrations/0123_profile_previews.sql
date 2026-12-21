create table public.builder_previews (
  builder_id uuid primary key references public.builder_profiles(id) on delete cascade,
  path text not null check (path ~ ('^' || builder_id::text || '/profile-[0-9a-f]{24}[.]bxv$')),
  thumb text not null check (thumb in (replace(path,'.bxv','.webp'),replace(path,'.bxv','.png'))),
  caption text not null default '' check (length(caption) <= 200),
  size integer[] not null check (array_ndims(size) = 1 and cardinality(size) = 3 and 0 < all(size)),
  blocks integer not null check (blocks > 0)
);
alter table public.builder_previews enable row level security;
grant select on public.builder_previews to anon, authenticated;
grant insert, update, delete on public.builder_previews to authenticated;
create policy preview_read on public.builder_previews for select using (
  exists (select 1 from public.builder_profiles b where b.id = builder_id and not b.is_hidden)
);
create policy preview_owner on public.builder_previews for all to authenticated
  using (auth.uid() = builder_id) with check (auth.uid() = builder_id);
