-- Requires 0124. Verification is separate from all user-editable cosmetics.
create table public.builder_verifications (
  builder_id uuid primary key references public.builder_profiles(id) on delete cascade,
  verified_at timestamptz not null default now(),
  verified_by uuid references public.profiles(id) on delete set null
);
alter table public.builder_verifications enable row level security;
revoke all on public.builder_verifications from anon, authenticated;
grant select(builder_id) on public.builder_verifications to anon, authenticated;
create policy read_verification on public.builder_verifications for select using (true);

create view public.profile_identity with (security_invoker = true) as
select coalesce(c.profile_id,v.builder_id) as profile_id, c.nickname, c.card, c.badge,
       v.builder_id is not null as verified
from public.profile_colors c full join public.builder_verifications v on c.profile_id=v.builder_id;
grant select on public.profile_identity to anon, authenticated;

create function public.admin_verify_builder(p_builder uuid, p_verified boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._require_admin();
  if p_verified then
    insert into public.builder_verifications(builder_id,verified_by)
      values (p_builder,auth.uid()) on conflict do nothing;
  else
    delete from public.builder_verifications where builder_id=p_builder;
  end if;
end;
$$;
revoke all on function public.admin_verify_builder(uuid,boolean) from public, anon;
grant execute on function public.admin_verify_builder(uuid,boolean) to authenticated;

create table public.builder_calendar (
  builder_id uuid references public.builder_profiles(id) on delete cascade,
  day date not null,
  available boolean not null,
  primary key(builder_id,day)
);
alter table public.builder_calendar enable row level security;
grant select on public.builder_calendar to anon, authenticated;
grant insert,update,delete on public.builder_calendar to authenticated;
create policy calendar_read on public.builder_calendar for select
  using (not public.is_builder_hidden(builder_id));
create policy calendar_edit on public.builder_calendar for all to authenticated
  using (auth.uid()=builder_id) with check (auth.uid()=builder_id);

-- Only aggregate counts can be read, through my_listing_stats().
create table public.listing_visits (
  builder_id uuid references public.builder_profiles(id) on delete cascade,
  day date not null,
  visitor bytea not null,
  primary key(builder_id,day,visitor)
);
alter table public.listing_visits enable row level security;
revoke all on public.listing_visits from anon, authenticated;

create function public.record_listing_visit(p_builder uuid, p_guest uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'UTC')::date;
  viewer uuid := coalesce(auth.uid(),p_guest);
begin
  if viewer is null or viewer=p_builder or not exists
    (select 1 from public.builder_profiles where id=p_builder and not is_hidden)
    then return; end if;
  insert into public.listing_visits values
    (p_builder,d,sha256(uuid_send(viewer) || uuid_send(p_builder) || date_send(d)))
    on conflict do nothing;
end;
$$;
revoke all on function public.record_listing_visit(uuid,uuid) from public;
grant execute on function public.record_listing_visit(uuid,uuid) to anon, authenticated;

create function public.my_listing_stats()
returns jsonb language sql stable security definer set search_path = '' as $$
  with clock as (select (now() at time zone 'UTC')::date as today)
  select jsonb_build_object(
    'today',count(*) filter(where day=today),
    'week',count(*) filter(where day>=today-6),
    'month',count(*) filter(where day>=today-29),
    'total',count(*))
  from public.listing_visits cross join clock where builder_id=auth.uid();
$$;
revoke all on function public.my_listing_stats() from public, anon;
grant execute on function public.my_listing_stats() to authenticated;
