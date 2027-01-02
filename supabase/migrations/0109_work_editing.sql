

create or replace function public.reorder_my_works(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  update public.works w
     set position = array_position(p_ids, w.id) - 1
   where w.builder_id = auth.uid()
     and w.id = any(p_ids);
end;
$$;

revoke all on function public.reorder_my_works(uuid[]) from public, anon;
grant execute on function public.reorder_my_works(uuid[]) to authenticated;


create or replace function public.reorder_work_photos(p_work uuid, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.works where id = p_work and builder_id = auth.uid()) then
    raise exception 'That work does not exist';
  end if;
  update public.portfolio_images p
     set position = array_position(p_ids, p.id) - 1
   where p.work_id = p_work
     and p.builder_id = auth.uid()
     and p.id = any(p_ids);
end;
$$;

revoke all on function public.reorder_work_photos(uuid, uuid[]) from public, anon;
grant execute on function public.reorder_work_photos(uuid, uuid[]) to authenticated;


create or replace function public.set_pinned_work(p_work uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if p_work is not null
     and not exists (select 1 from public.works where id = p_work and builder_id = auth.uid()) then
    raise exception 'That work does not exist';
  end if;
  update public.works set is_pinned = false
   where builder_id = auth.uid() and is_pinned and id is distinct from p_work;
  if p_work is not null then
    update public.works set is_pinned = true where id = p_work;
  end if;
end;
$$;

revoke all on function public.set_pinned_work(uuid) from public, anon;
grant execute on function public.set_pinned_work(uuid) to authenticated;


create or replace function public.save_work_coauthors(p_work uuid, p_items jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.works where id = p_work and builder_id = auth.uid()) then
    raise exception 'That work does not exist';
  end if;

  delete from public.work_coauthors where work_id = p_work;

  insert into public.work_coauthors (work_id, coauthor_id, name, role, position)
  select p_work,
         nullif(item ->> 'coauthor_id', '')::uuid,
         case when nullif(item ->> 'coauthor_id', '') is null
              then nullif(btrim(item ->> 'name'), '') end,
         nullif(btrim(item ->> 'role'), ''),
         (ord - 1)::smallint
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as t(item, ord);
end;
$$;

revoke all on function public.save_work_coauthors(uuid, jsonb) from public, anon;
grant execute on function public.save_work_coauthors(uuid, jsonb) to authenticated;


create or replace function public.reorder_my_price_tiers(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  update public.builder_price_tiers t
     set position = array_position(p_ids, t.id) - 1
   where t.builder_id = auth.uid()
     and t.id = any(p_ids);
end;
$$;

revoke all on function public.reorder_my_price_tiers(uuid[]) from public, anon;
grant execute on function public.reorder_my_price_tiers(uuid[]) to authenticated;


drop trigger if exists portfolio_images_sync_shell_position on public.portfolio_images;


notify pgrst, 'reload schema';
