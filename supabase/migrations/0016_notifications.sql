
create extension if not exists "pgcrypto";

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_unread_idx
  on public.notifications (user_id)
  where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "owner reads own notifications" on public.notifications;
create policy "owner reads own notifications"
  on public.notifications for select
  using (user_id = auth.uid());

drop policy if exists "owner updates own notifications" on public.notifications;
create policy "owner updates own notifications"
  on public.notifications for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public._notify(
  p_user  uuid,
  p_type  text,
  p_title text,
  p_body  text,
  p_link  text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null then
    return;
  end if;
  insert into public.notifications (user_id, type, title, body, link)
  values (p_user, p_type, p_title, p_body, p_link);
end;
$$;

revoke all on function public._notify(uuid, text, text, text, text) from public;

create or replace function public._post_order_event(
  p_order_id uuid,
  p_conv_id  uuid,
  p_event    text,
  p_body     text,
  p_meta     jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta  jsonb;
  v_buyer uuid;
  v_builder uuid;
  v_title text;
  v_link  text := '/orders/?id=' || p_order_id::text;
  r uuid;
begin
  v_meta := coalesce(p_meta, '{}'::jsonb)
         || jsonb_build_object('event', p_event, 'order_id', p_order_id);

  insert into public.messages (conversation_id, sender_id, body, msg_type, meta)
  values (p_conv_id, auth.uid(), p_body, 'order_event', v_meta);

  v_title := case p_event
    when 'paid'             then 'Order paid'
    when 'started'          then 'Work started'
    when 'delivered'        then 'Delivery ready to review'
    when 'completed'        then 'Order completed'
    when 'cancelled'        then 'Order cancelled'
    when 'disputed'         then 'Dispute opened'
    when 'dispute_released' then 'Dispute resolved'
    when 'dispute_refunded' then 'Dispute resolved'
    else 'Order update'
  end;

  select buyer_id, builder_id into v_buyer, v_builder
    from public.orders where id = p_order_id;

  foreach r in array array[v_buyer, v_builder] loop
    if r is not null and r <> auth.uid() then
      perform public._notify(r, p_event, v_title, p_body, v_link);
    end if;
  end loop;
end;
$$;

revoke all on function public._post_order_event(uuid, uuid, text, text, jsonb) from public;

create or replace function public.leave_review(
  p_order uuid,
  p_rating int,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_buyer uuid;
  v_builder uuid;
  v_status public.order_status;
  v_body text := nullif(btrim(coalesce(p_body, '')), '');
  v_review_id uuid;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5';
  end if;

  select buyer_id, builder_id, status
    into v_buyer, v_builder, v_status
    from public.orders
   where id = p_order
   for update;

  if v_buyer is null then
    raise exception 'Order not found';
  end if;
  if v_buyer <> me then
    raise exception 'Only the buyer can review this order';
  end if;
  if v_builder = me then
    raise exception 'You cannot review your own work';
  end if;
  if v_status <> 'completed' then
    raise exception 'You can only review a completed order';
  end if;
  if exists (select 1 from public.reviews where order_id = p_order) then
    raise exception 'This order has already been reviewed';
  end if;

  insert into public.reviews (order_id, reviewer_id, builder_id, rating, body)
  values (p_order, me, v_builder, p_rating, v_body)
  returning id into v_review_id;

  perform public.recompute_builder_review_stats(v_builder);

  perform public._notify(
    v_builder,
    'review',
    'New review',
    'You received a ' || p_rating::text || '★ review.',
    '/orders/?id=' || p_order::text
  );

  return v_review_id;
end;
$$;

revoke all on function public.leave_review(uuid, int, text) from public;
grant execute on function public.leave_review(uuid, int, text) to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end$$;

notify pgrst, 'reload schema';
