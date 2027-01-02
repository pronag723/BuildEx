
create extension if not exists "pgcrypto";

create table if not exists public.payouts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  builder_id uuid not null references public.profiles(id) on delete cascade,
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'USDT',
  destination text,
  provider text not null default 'nowpayments',
  provider_batch_id text,
  provider_payout_id text,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'sent', 'failed', 'blocked')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);

create index if not exists payouts_status_idx on public.payouts (status);
create index if not exists payouts_builder_idx on public.payouts (builder_id, created_at desc);
create index if not exists payouts_batch_idx on public.payouts (provider_batch_id);

drop trigger if exists payouts_touch_updated_at on public.payouts;
create trigger payouts_touch_updated_at
  before update on public.payouts
  for each row execute function public.touch_order_updated_at();

alter table public.payouts enable row level security;

drop policy if exists "participants read payouts" on public.payouts;
create policy "participants read payouts"
  on public.payouts for select
  using (
    builder_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

create or replace function public._enqueue_payout(p_order uuid)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_builder      uuid;
  v_earnings     int;
  v_wallet       text;
  v_payout_method text;
  v_currency     text;
begin
  if exists (select 1 from public.payouts where order_id = p_order) then
    return;
  end if;

  select o.builder_id, o.builder_earnings_kopecks
    into v_builder, v_earnings
    from public.orders o
   where o.id = p_order;

  if v_builder is null then
    return;
  end if;

  select nullif(btrim(coalesce(payout_details, '')), ''),
         coalesce(payout_method, 'usdt_trc20')
    into v_wallet, v_payout_method
    from public.builder_profiles
   where id = v_builder;

  v_currency := case v_payout_method
    when 'usdt_erc20' then 'usdterc20'
    else 'usdttrc20'
  end;

  insert into public.payouts (order_id, builder_id, amount_cents, currency, destination, status)
  values (
    p_order,
    v_builder,
    coalesce(v_earnings, 0),
    v_currency,
    v_wallet,
    case when v_wallet is null then 'blocked' else 'pending' end
  );
end;
$$;

revoke all on function public._enqueue_payout(uuid) from public;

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
  perform public.recompute_builder_rank(v_builder);
  perform public._accrue_studio_override(p_order);
  perform public._enqueue_payout(p_order);
end;
$$;

revoke all on function public.buyer_confirm_complete(uuid) from public;
grant execute on function public.buyer_confirm_complete(uuid) to authenticated;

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
    perform public._accrue_studio_override(p_order);
    perform public._enqueue_payout(p_order);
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

    update public.studio_overrides
       set status = 'clawed_back'
     where order_id = p_order
       and status = 'accrued';
  end if;
end;
$$;

revoke all on function public.resolve_dispute(uuid, text, text) from public;
grant execute on function public.resolve_dispute(uuid, text, text) to authenticated;


create or replace function public.mark_payouts_processing(p_payouts uuid[], p_batch_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.payouts
     set status = 'processing',
         provider_batch_id = p_batch_id
   where id = any(p_payouts)
     and status = 'pending';
end;
$$;
revoke all on function public.mark_payouts_processing(uuid[], text) from public;
grant execute on function public.mark_payouts_processing(uuid[], text) to service_role;

create or replace function public.mark_payouts_sent(p_batch_id text, p_raw jsonb default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.payouts
     set status = 'sent',
         sent_at = now(),
         raw = coalesce(p_raw, raw)
   where provider_batch_id = p_batch_id
     and status = 'processing';
end;
$$;
revoke all on function public.mark_payouts_sent(text, jsonb) from public;
grant execute on function public.mark_payouts_sent(text, jsonb) to service_role;

create or replace function public.mark_payouts_failed(p_batch_id text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.payouts
     set status = 'failed',
         raw = coalesce(
           case when p_note is null then null
                else jsonb_build_object('error', p_note) end,
           raw
         )
   where provider_batch_id = p_batch_id
     and status = 'processing';
end;
$$;
revoke all on function public.mark_payouts_failed(text, text) from public;
grant execute on function public.mark_payouts_failed(text, text) to service_role;

create or replace function public.admin_requeue_payout(p_payout uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_builder uuid;
  v_wallet text;
  v_status text;
begin
  perform public._require_admin();

  select builder_id, status into v_builder, v_status
    from public.payouts where id = p_payout for update;
  if v_builder is null then
    raise exception 'Payout not found';
  end if;
  if v_status not in ('blocked', 'failed') then
    raise exception 'Only blocked or failed payouts can be re-queued';
  end if;

  select nullif(btrim(coalesce(payout_details, '')), '')
    into v_wallet
    from public.builder_profiles where id = v_builder;
  if v_wallet is null then
    raise exception 'Builder still has no payout wallet on file';
  end if;

  update public.payouts
     set status = 'pending',
         destination = v_wallet,
         provider_batch_id = null
   where id = p_payout;
end;
$$;
revoke all on function public.admin_requeue_payout(uuid) from public;
grant execute on function public.admin_requeue_payout(uuid) to authenticated;

notify pgrst, 'reload schema';
