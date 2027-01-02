
create extension if not exists "pgcrypto";

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  builder_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text check (body is null or char_length(body) <= 4000),
  created_at timestamptz not null default now()
);

create index if not exists reviews_builder_idx
  on public.reviews (builder_id, created_at desc);

alter table public.reviews enable row level security;

drop policy if exists "reviews are public" on public.reviews;
create policy "reviews are public"
  on public.reviews for select
  using (true);


alter table public.builder_profiles
  add column if not exists avg_rating numeric(3, 2) not null default 0,
  add column if not exists reviews_count int not null default 0,
  add column if not exists completed_orders int not null default 0;

create or replace function public.recompute_builder_review_stats(p_builder uuid)
returns void
language plpgsql
set search_path = public
as $$
begin
  update public.builder_profiles bp
     set avg_rating = coalesce((
           select round(avg(r.rating)::numeric, 2)
             from public.reviews r
            where r.builder_id = p_builder
         ), 0),
         reviews_count = (
           select count(*)
             from public.reviews r
            where r.builder_id = p_builder
         ),
         completed_orders = (
           select count(*)
             from public.orders o
            where o.builder_id = p_builder
              and o.status = 'completed'
         )
   where bp.id = p_builder;
end;
$$;

revoke all on function public.recompute_builder_review_stats(uuid) from public;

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

  return v_review_id;
end;
$$;

revoke all on function public.leave_review(uuid, int, text) from public;
grant execute on function public.leave_review(uuid, int, text) to authenticated;

create or replace function public.buyer_confirm_complete(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_buyer uuid;
  v_builder uuid;
  v_status public.order_status;
  v_conv uuid;
begin
  if me is null then
    raise exception 'Not authenticated';
  end if;

  select buyer_id, builder_id, status into v_buyer, v_builder, v_status
    from public.orders where id = p_order for update;

  if v_buyer is null then raise exception 'Order not found'; end if;
  if v_buyer <> me then raise exception 'Only the buyer can confirm'; end if;
  if v_status <> 'delivered' then raise exception 'Order is not awaiting confirmation'; end if;

  update public.orders
     set status = 'completed',
         completed_at = now()
   where id = p_order;

  v_conv := public._ensure_order_conversation(p_order);
  perform public._post_order_event(
    p_order, v_conv, 'completed',
    'Buyer confirmed the delivery - order completed.',
    '{}'::jsonb
  );

  perform public.recompute_builder_review_stats(v_builder);
end;
$$;

revoke all on function public.buyer_confirm_complete(uuid) from public;
grant execute on function public.buyer_confirm_complete(uuid) to authenticated;

do $$
declare
  b uuid;
begin
  for b in select id from public.builder_profiles loop
    perform public.recompute_builder_review_stats(b);
  end loop;
end$$;

notify pgrst, 'reload schema';
