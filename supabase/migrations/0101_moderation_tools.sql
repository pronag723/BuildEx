

alter table public.builder_profiles
  add column if not exists is_hidden boolean not null default false,
  add column if not exists hidden_at timestamptz,
  add column if not exists hidden_by uuid references public.profiles(id) on delete set null,
  add column if not exists hidden_reason text;

create index if not exists builder_profiles_hidden_idx
  on public.builder_profiles (id)
  where is_hidden;

revoke insert (is_hidden, hidden_at, hidden_by, hidden_reason)
  on public.builder_profiles from anon, authenticated;
revoke update (is_hidden, hidden_at, hidden_by, hidden_reason)
  on public.builder_profiles from anon, authenticated;


drop policy if exists "builder profiles are viewable" on public.builder_profiles;
create policy "builder profiles are viewable"
  on public.builder_profiles for select
  using (
    is_hidden = false
    or id = auth.uid()
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
    )
  );

create or replace function public.is_builder_hidden(p_builder uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select bp.is_hidden from public.builder_profiles bp where bp.id = p_builder),
    false
  );
$$;

revoke all on function public.is_builder_hidden(uuid) from public;
grant execute on function public.is_builder_hidden(uuid) to anon, authenticated;

drop policy if exists "portfolio images are viewable" on public.portfolio_images;
create policy "portfolio images are viewable"
  on public.portfolio_images for select
  using (
    builder_id = auth.uid()
    or not public.is_builder_hidden(builder_id)
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
    )
  );


alter table public.conversation_reports
  add column if not exists resolution_note text;


create or replace function public.admin_set_builder_hidden(
  p_builder uuid,
  p_hidden boolean,
  p_reason text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hidden boolean := coalesce(p_hidden, false);
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  perform public._require_admin();

  if p_builder is null then
    raise exception 'No builder given';
  end if;

  if not exists (select 1 from public.builder_profiles where id = p_builder) then
    raise exception 'That builder profile does not exist';
  end if;

  update public.builder_profiles
     set is_hidden     = v_hidden,
         hidden_at     = case when v_hidden then now() else null end,
         hidden_by     = case when v_hidden then auth.uid() else null end,
         hidden_reason = case when v_hidden then left(v_reason, 2000) else null end
   where id = p_builder;

  return v_hidden;
end;
$$;

revoke all on function public.admin_set_builder_hidden(uuid, boolean, text) from public;
grant execute on function public.admin_set_builder_hidden(uuid, boolean, text) to authenticated;


create or replace function public.admin_remove_portfolio_image(p_image uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_path text;
  v_builder uuid;
begin
  perform public._require_admin();

  if p_image is null then
    raise exception 'No image given';
  end if;

  select storage_path, builder_id
    into v_path, v_builder
    from public.portfolio_images
   where id = p_image;

  if v_builder is null then
    return false;
  end if;

  if v_path is not null and btrim(v_path) <> '' then
    delete from storage.objects
     where bucket_id = 'portfolios'
       and name = v_path;
  end if;

  delete from public.portfolio_images where id = p_image;

  return true;
end;
$$;

revoke all on function public.admin_remove_portfolio_image(uuid) from public;
grant execute on function public.admin_remove_portfolio_image(uuid) to authenticated;


create or replace function public.admin_list_builders(p_search text default null)
returns table (
  builder_id uuid,
  username text,
  display_name text,
  avatar_url text,
  tagline text,
  joined_at timestamptz,
  onboarding_completed_at timestamptz,
  last_seen_at timestamptz,
  portfolio_count int,
  is_hidden boolean,
  hidden_at timestamptz,
  hidden_reason text,
  hidden_by_username text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform public._require_admin();

  return query
    select
      p.id,
      p.username,
      p.display_name,
      p.avatar_url,
      bp.tagline,
      p.created_at,
      p.onboarding_completed_at,
      p.last_seen_at,
      (select count(*)::int from public.portfolio_images pi where pi.builder_id = p.id),
      bp.is_hidden,
      bp.hidden_at,
      bp.hidden_reason,
      hb.username
    from public.builder_profiles bp
    join public.profiles p on p.id = bp.id
    left join public.profiles hb on hb.id = bp.hidden_by
   where v_search is null
      or p.username ilike '%' || v_search || '%'
      or coalesce(p.display_name, '') ilike '%' || v_search || '%'
   order by bp.is_hidden desc, p.created_at desc;
end;
$$;

revoke all on function public.admin_list_builders(text) from public;
grant execute on function public.admin_list_builders(text) to authenticated;


create or replace function public.admin_list_conversation_reports(p_status text default null)
returns table (
  report_id uuid,
  conversation_id uuid,
  reason text,
  status text,
  created_at timestamptz,
  reviewed_at timestamptz,
  resolution_note text,
  reviewer_username text,
  reporter_id uuid,
  reporter_username text,
  reporter_display_name text,
  reporter_avatar_url text,
  other_id uuid,
  other_username text,
  other_display_name text,
  other_avatar_url text,
  other_is_builder boolean,
  other_is_hidden boolean,
  message_count int
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text := coalesce(nullif(btrim(coalesce(p_status, '')), ''), 'open');
begin
  perform public._require_admin();

  return query
    select
      r.id,
      r.conversation_id,
      r.reason,
      r.status,
      r.created_at,
      r.reviewed_at,
      r.resolution_note,
      rv.username,
      rp.id, rp.username, rp.display_name, rp.avatar_url,
      op.id, op.username, op.display_name, op.avatar_url,
      (obp.id is not null),
      coalesce(obp.is_hidden, false),
      (select count(*)::int from public.messages m where m.conversation_id = r.conversation_id)
    from public.conversation_reports r
    join public.conversations c on c.id = r.conversation_id
    join public.profiles rp on rp.id = r.reporter_id
    join public.profiles op
      on op.id = case when c.user_a = r.reporter_id then c.user_b else c.user_a end
    left join public.builder_profiles obp on obp.id = op.id
    left join public.profiles rv on rv.id = r.reviewed_by
   where v_status = 'all' or r.status = v_status
   order by r.created_at desc;
end;
$$;

revoke all on function public.admin_list_conversation_reports(text) from public;
grant execute on function public.admin_list_conversation_reports(text) to authenticated;


create or replace function public.admin_resolve_conversation_report(
  p_report uuid,
  p_status text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  perform public._require_admin();

  if v_status not in ('reviewed', 'dismissed') then
    raise exception 'A report is closed as either reviewed or dismissed';
  end if;

  if not exists (select 1 from public.conversation_reports where id = p_report) then
    raise exception 'That report does not exist';
  end if;

  update public.conversation_reports
     set status          = v_status,
         resolution_note = left(v_note, 2000),
         reviewed_by     = auth.uid(),
         reviewed_at     = now()
   where id = p_report;
end;
$$;

revoke all on function public.admin_resolve_conversation_report(uuid, text, text) from public;
grant execute on function public.admin_resolve_conversation_report(uuid, text, text) to authenticated;


create or replace function public.admin_get_conversation_messages(p_conversation uuid)
returns table (
  id uuid,
  sender_id uuid,
  sender_username text,
  sender_display_name text,
  sender_avatar_url text,
  body text,
  msg_type text,
  meta jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._require_admin();

  return query
    select m.id, m.sender_id, s.username, s.display_name, s.avatar_url,
           m.body, m.msg_type, m.meta, m.created_at
      from public.messages m
      join public.profiles s on s.id = m.sender_id
     where m.conversation_id = p_conversation
     order by m.created_at asc;
end;
$$;

revoke all on function public.admin_get_conversation_messages(uuid) from public;
grant execute on function public.admin_get_conversation_messages(uuid) to authenticated;


notify pgrst, 'reload schema';
