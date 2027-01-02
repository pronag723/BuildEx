
create extension if not exists "pgcrypto";

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  provider text not null default 'nowpayments',
  invoice_id text,
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'USD',
  method text check (method is null or method in ('crypto', 'card')),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'refunded')),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_status_idx on public.payments (status);

drop trigger if exists payments_touch_updated_at on public.payments;
create trigger payments_touch_updated_at
  before update on public.payments
  for each row execute function public.touch_order_updated_at();

alter table public.payments enable row level security;

drop policy if exists "participants read payments" on public.payments;
create policy "participants read payments"
  on public.payments for select
  using (
    exists (
      select 1 from public.orders o
       where o.id = payments.order_id
         and (o.buyer_id = auth.uid() or o.builder_id = auth.uid())
    )
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
    )
  );

alter table public.builder_profiles
  add column if not exists payout_method text
    check (payout_method is null or payout_method in ('crypto', 'card')),
  add column if not exists payout_details text
    check (payout_details is null or char_length(payout_details) <= 400);

grant insert (payout_method, payout_details) on public.builder_profiles to authenticated;
grant update (payout_method, payout_details) on public.builder_profiles to authenticated;

create or replace function public.mark_order_paid_internal(
  p_order uuid,
  p_invoice text default null,
  p_amount_cents int default null,
  p_method text default null,
  p_raw jsonb default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status public.order_status;
  v_price int;
begin
  select status, price_kopecks into v_status, v_price
    from public.orders where id = p_order for update;

  if v_status is null then
    raise exception 'Order not found';
  end if;

  insert into public.payments (order_id, invoice_id, amount_cents, method, status, raw)
  values (
    p_order,
    p_invoice,
    coalesce(p_amount_cents, v_price),
    nullif(p_method, ''),
    'paid',
    p_raw
  )
  on conflict (order_id) do update
    set invoice_id = coalesce(excluded.invoice_id, public.payments.invoice_id),
        method     = coalesce(excluded.method, public.payments.method),
        status     = 'paid',
        raw        = coalesce(excluded.raw, public.payments.raw);

  if v_status <> 'pending_payment' then
    return;
  end if;

  update public.orders
     set status = 'paid',
         paid_at = now()
   where id = p_order;
end;
$$;

revoke all on function public.mark_order_paid_internal(uuid, text, int, text, jsonb) from public;
grant execute on function public.mark_order_paid_internal(uuid, text, int, text, jsonb) to service_role;

create or replace function public.record_pending_payment(
  p_order uuid,
  p_invoice text,
  p_amount_cents int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.payments (order_id, invoice_id, amount_cents, status)
  values (p_order, p_invoice, p_amount_cents, 'pending')
  on conflict (order_id) do update
    set invoice_id = excluded.invoice_id,
        amount_cents = excluded.amount_cents,
        status = case when public.payments.status = 'paid' then 'paid' else 'pending' end;
end;
$$;

revoke all on function public.record_pending_payment(uuid, text, int) from public;
grant execute on function public.record_pending_payment(uuid, text, int) to service_role;


notify pgrst, 'reload schema';
