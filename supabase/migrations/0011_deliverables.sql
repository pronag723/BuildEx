
insert into storage.buckets (id, name, public, file_size_limit)
values ('deliverables', 'deliverables', false, 209715200)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

create table if not exists public.order_deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  note text,
  created_at timestamptz not null default now(),
  constraint order_deliveries_unique_order unique (order_id)
);

create index if not exists order_deliveries_order_idx
  on public.order_deliveries (order_id);

alter table public.order_deliveries enable row level security;

drop policy if exists "participants read order_deliveries" on public.order_deliveries;
create policy "participants read order_deliveries"
  on public.order_deliveries for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.buyer_id = auth.uid() or o.builder_id = auth.uid())
    )
  );



drop policy if exists "deliverables: builder writes own order" on storage.objects;
create policy "deliverables: builder writes own order"
  on storage.objects for insert
  with check (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and o.builder_id = auth.uid()
        and o.status = 'in_progress'
    )
  );

drop policy if exists "deliverables: builder mutates own pre-delivery" on storage.objects;
create policy "deliverables: builder mutates own pre-delivery"
  on storage.objects for update
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and o.builder_id = auth.uid()
        and o.status = 'in_progress'
    )
  );

drop policy if exists "deliverables: builder removes own pre-delivery" on storage.objects;
create policy "deliverables: builder removes own pre-delivery"
  on storage.objects for delete
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and o.builder_id = auth.uid()
        and o.status = 'in_progress'
    )
  );

drop policy if exists "deliverables: buyer-after-complete or builder-anytime" on storage.objects;
create policy "deliverables: buyer-after-complete or builder-anytime"
  on storage.objects for select
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and (
          o.builder_id = auth.uid()
          or (o.buyer_id = auth.uid() and o.status = 'completed')
        )
    )
  );

create or replace function public.builder_attach_delivery(
  p_order     uuid,
  p_path      text,
  p_file_name text,
  p_size      bigint,
  p_note      text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_builder uuid;
  v_status public.order_status;
  v_conv uuid;
  v_delivery_id uuid;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;
  if p_path is null or char_length(btrim(p_path)) = 0 then
    raise exception 'Storage path required';
  end if;
  if p_file_name is null or char_length(btrim(p_file_name)) = 0 then
    raise exception 'File name required';
  end if;
  if p_size is null or p_size < 0 then
    raise exception 'Invalid file size';
  end if;

  select builder_id, status into v_builder, v_status
    from public.orders where id = p_order for update;

  if v_builder is null then raise exception 'Order not found'; end if;
  if v_builder <> me  then raise exception 'Only the builder can deliver'; end if;
  if v_status <> 'in_progress' then
    raise exception 'Order is not in a deliverable state';
  end if;

  if split_part(p_path, '/', 1) <> p_order::text then
    raise exception 'Storage path must be scoped to this order';
  end if;

  insert into public.order_deliveries (order_id, storage_path, file_name, size_bytes, note)
  values (p_order, p_path, p_file_name, p_size, nullif(btrim(coalesce(p_note, '')), ''))
  on conflict (order_id) do update
    set storage_path = excluded.storage_path,
        file_name    = excluded.file_name,
        size_bytes   = excluded.size_bytes,
        note         = excluded.note,
        created_at   = now()
  returning id into v_delivery_id;

  update public.orders
     set status = 'delivered',
         delivered_at = now()
   where id = p_order;

  v_conv := public._ensure_order_conversation(p_order);
  perform public._post_order_event(
    p_order, v_conv, 'delivered',
    'Builder delivered the world - review and confirm to unlock the download.',
    jsonb_build_object(
      'file_name', p_file_name,
      'size_bytes', p_size,
      'note', nullif(btrim(coalesce(p_note, '')), '')
    )
  );

  return v_delivery_id;
end;
$$;

revoke all on function public.builder_attach_delivery(uuid, text, text, bigint, text) from public;
grant execute on function public.builder_attach_delivery(uuid, text, text, bigint, text) to authenticated;

create or replace function public.get_delivery_info(p_order uuid)
returns table (
  storage_path text,
  file_name    text,
  size_bytes   bigint,
  note         text,
  created_at   timestamptz,
  status       public.order_status,
  is_buyer     boolean,
  is_builder   boolean,
  unlocked     boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_buyer uuid;
  v_builder uuid;
  v_status public.order_status;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;

  select o.buyer_id, o.builder_id, o.status
    into v_buyer, v_builder, v_status
    from public.orders o where o.id = p_order;

  if v_buyer is null then
    raise exception 'Order not found';
  end if;
  if me <> v_buyer and me <> v_builder then
    raise exception 'Not a party to this order';
  end if;

  return query
    select
      d.storage_path,
      d.file_name,
      d.size_bytes,
      d.note,
      d.created_at,
      v_status,
      (me = v_buyer)   as is_buyer,
      (me = v_builder) as is_builder,
      (me = v_builder)
        or (me = v_buyer and v_status = 'completed') as unlocked
    from public.order_deliveries d
    where d.order_id = p_order;
end;
$$;

revoke all on function public.get_delivery_info(uuid) from public;
grant execute on function public.get_delivery_info(uuid) to authenticated;

notify pgrst, 'reload schema';
