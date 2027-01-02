
create extension if not exists "pgcrypto";

alter table public.profiles
  add column if not exists is_admin boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'dispute_status') then
    create type public.dispute_status as enum (
      'open',
      'resolved_release',
      'resolved_refund'
    );
  end if;
end$$;

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  opened_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 4000),
  status public.dispute_status not null default 'open',
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 4000),
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists disputes_status_idx
  on public.disputes (status, created_at desc);

alter table public.disputes enable row level security;

drop policy if exists "participants and admins read disputes" on public.disputes;
create policy "participants and admins read disputes"
  on public.disputes for select
  using (
    exists (
      select 1 from public.orders o
       where o.id = disputes.order_id
         and (o.buyer_id = auth.uid() or o.builder_id = auth.uid())
    )
    or exists (
      select 1 from public.profiles p
       where p.id = auth.uid() and p.is_admin
    )
  );

create or replace function public.open_dispute(p_order uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_buyer uuid;
  v_status public.order_status;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_dispute_id uuid;
  v_conv uuid;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;
  if v_reason is null then
    raise exception 'A reason is required to open a dispute';
  end if;

  select buyer_id, status into v_buyer, v_status
    from public.orders where id = p_order for update;

  if v_buyer is null then
    raise exception 'Order not found';
  end if;
  if v_buyer <> me then
    raise exception 'Only the buyer can open a dispute';
  end if;
  if v_status <> 'delivered' then
    raise exception 'A dispute can only be opened on a delivered order';
  end if;
  if exists (select 1 from public.disputes where order_id = p_order) then
    raise exception 'A dispute has already been opened for this order';
  end if;

  update public.orders
     set status = 'disputed'
   where id = p_order;

  insert into public.disputes (order_id, opened_by, reason, status)
  values (p_order, me, v_reason, 'open')
  returning id into v_dispute_id;

  v_conv := public._ensure_order_conversation(p_order);
  perform public._post_order_event(
    p_order, v_conv, 'disputed',
    'Buyer opened a dispute - our team will review the delivery.',
    '{}'::jsonb
  );

  return v_dispute_id;
end;
$$;

revoke all on function public.open_dispute(uuid, text) from public;
grant execute on function public.open_dispute(uuid, text) to authenticated;

create or replace function public.resolve_dispute(
  p_order uuid,
  p_outcome text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_is_admin boolean;
  v_builder uuid;
  v_status public.order_status;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_conv uuid;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;

  select is_admin into v_is_admin from public.profiles where id = me;
  if v_is_admin is not true then
    raise exception 'Only an admin can resolve disputes';
  end if;
  if p_outcome not in ('release', 'refund') then
    raise exception 'Outcome must be release or refund';
  end if;

  select builder_id, status into v_builder, v_status
    from public.orders where id = p_order for update;

  if v_builder is null then
    raise exception 'Order not found';
  end if;
  if v_status <> 'disputed' then
    raise exception 'Order is not under dispute';
  end if;
  if not exists (
    select 1 from public.disputes where order_id = p_order and status = 'open'
  ) then
    raise exception 'No open dispute for this order';
  end if;

  v_conv := public._ensure_order_conversation(p_order);

  if p_outcome = 'release' then
    update public.orders
       set status = 'completed',
           completed_at = now()
     where id = p_order;

    update public.disputes
       set status = 'resolved_release',
           resolution_note = v_note,
           resolved_by = me,
           resolved_at = now()
     where order_id = p_order;

    perform public._post_order_event(
      p_order, v_conv, 'dispute_released',
      'Dispute resolved - released to the builder. Order completed.',
      '{}'::jsonb
    );

    perform public.recompute_builder_review_stats(v_builder);
    perform public.recompute_builder_rank(v_builder);
  else
    update public.orders
       set status = 'cancelled',
           cancelled_at = now()
     where id = p_order;

    update public.disputes
       set status = 'resolved_refund',
           resolution_note = v_note,
           resolved_by = me,
           resolved_at = now()
     where order_id = p_order;

    perform public._post_order_event(
      p_order, v_conv, 'dispute_refunded',
      'Dispute resolved - refunded to the buyer. Order cancelled.',
      '{}'::jsonb
    );
  end if;
end;
$$;

revoke all on function public.resolve_dispute(uuid, text, text) from public;
grant execute on function public.resolve_dispute(uuid, text, text) to authenticated;

create or replace function public.list_open_disputes()
returns table (
  dispute_id uuid,
  order_id uuid,
  reason text,
  opened_at timestamptz,
  building_size text,
  style text,
  brief text,
  price_kopecks int,
  buyer_id uuid,
  buyer_username text,
  buyer_display_name text,
  builder_id uuid,
  builder_username text,
  builder_display_name text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ) then
    return;
  end if;

  return query
    select d.id, d.order_id, d.reason, d.created_at,
           o.building_size, o.style, o.brief, o.price_kopecks,
           b.id, b.username, b.display_name,
           bu.id, bu.username, bu.display_name
      from public.disputes d
      join public.orders o on o.id = d.order_id
      join public.profiles b on b.id = o.buyer_id
      join public.profiles bu on bu.id = o.builder_id
     where d.status = 'open'
     order by d.created_at asc;
end;
$$;

revoke all on function public.list_open_disputes() from public;
grant execute on function public.list_open_disputes() to authenticated;

notify pgrst, 'reload schema';
