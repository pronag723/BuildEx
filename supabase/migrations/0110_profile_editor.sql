

do $$
begin
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'works' and column_name = 'layout_size'
  ) then
    alter table public.works
      add column layout_size text not null default 's';

    update public.works set layout_size = 'l' where is_pinned;

    update public.works w
       set position = r.rn - 1
      from (
        select id,
               row_number() over (partition by builder_id
                                  order by is_pinned desc, position, created_at) as rn
          from public.works
      ) r
     where w.id = r.id
       and w.position is distinct from r.rn - 1;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'works_layout_size_valid') then
    alter table public.works
      add constraint works_layout_size_valid check (layout_size in ('s', 'w', 't', 'l'));
  end if;
end;
$$;

grant update (layout_size) on public.works to authenticated;


create or replace function public.save_my_works_layout(p_ids uuid[], p_sizes text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if p_ids is null or p_sizes is null
     or coalesce(cardinality(p_ids), 0) <> coalesce(cardinality(p_sizes), 0) then
    raise exception 'Every work needs a size';
  end if;
  if cardinality(p_ids) > public.works_per_builder_max() then
    raise exception 'You can have up to % works.', public.works_per_builder_max();
  end if;
  if exists (select 1 from unnest(p_sizes) s where s is null or s not in ('s', 'w', 't', 'l')) then
    raise exception 'Unknown work size';
  end if;
  if (select count(distinct x) from unnest(p_ids) x) <> cardinality(p_ids) then
    raise exception 'A work is listed twice';
  end if;

  update public.works w
     set position = (l.ord - 1)::int,
         layout_size = l.size
    from unnest(p_ids, p_sizes) with ordinality as l(id, size, ord)
   where w.id = l.id
     and w.builder_id = auth.uid();
end;
$$;

revoke all on function public.save_my_works_layout(uuid[], text[]) from public, anon;
grant execute on function public.save_my_works_layout(uuid[], text[]) to authenticated;


alter table public.builder_profiles
  add column if not exists header_bg_kind text not null default 'none',
  add column if not exists header_bg_color text,
  add column if not exists header_bg_image_url text,
  add column if not exists header_bg_dim smallint not null default 45;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'builder_profiles_header_bg_kind_valid') then
    alter table public.builder_profiles
      add constraint builder_profiles_header_bg_kind_valid
      check (header_bg_kind in ('none', 'color', 'image'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'builder_profiles_header_bg_color_valid') then
    alter table public.builder_profiles
      add constraint builder_profiles_header_bg_color_valid
      check (header_bg_color is null or header_bg_color ~ '^#[0-9a-fA-F]{6}$');
  end if;

  if not exists (select 1 from pg_constraint where conname = 'builder_profiles_header_bg_image_valid') then
    alter table public.builder_profiles
      add constraint builder_profiles_header_bg_image_valid
      check (
        header_bg_image_url is null
        or (
          char_length(header_bg_image_url) <= 500
          and header_bg_image_url ~ '^https://[^\s"''<>\\`]+$'
          and position(('/portfolios/' || id::text || '/') in header_bg_image_url) > 0
        )
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'builder_profiles_header_bg_dim_range') then
    alter table public.builder_profiles
      add constraint builder_profiles_header_bg_dim_range
      check (header_bg_dim between 0 and 90);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'builder_profiles_header_bg_complete') then
    alter table public.builder_profiles
      add constraint builder_profiles_header_bg_complete
      check (
        (header_bg_kind <> 'color' or header_bg_color is not null)
        and (header_bg_kind <> 'image' or header_bg_image_url is not null)
      );
  end if;
end;
$$;

grant insert (header_bg_kind, header_bg_color, header_bg_image_url, header_bg_dim)
  on public.builder_profiles to authenticated;
grant update (header_bg_kind, header_bg_color, header_bg_image_url, header_bg_dim)
  on public.builder_profiles to authenticated;


notify pgrst, 'reload schema';
