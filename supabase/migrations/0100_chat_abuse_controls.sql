
create extension if not exists "pgcrypto";



create or replace function public.chat_new_conversations_per_hour()
returns int
language sql
immutable
set search_path = public
as $$ select 10; $$;

create or replace function public.chat_new_conversations_per_day()
returns int
language sql
immutable
set search_path = public
as $$ select 30; $$;

revoke all on function public.chat_new_conversations_per_hour() from public;
revoke all on function public.chat_new_conversations_per_day() from public;
grant execute on function public.chat_new_conversations_per_hour() to authenticated;
grant execute on function public.chat_new_conversations_per_day() to authenticated;

create or replace function public.chat_reports_per_day()
returns int
language sql
immutable
set search_path = public
as $$ select 20; $$;

revoke all on function public.chat_reports_per_day() from public;
grant execute on function public.chat_reports_per_day() to authenticated;


create table if not exists public.conversation_opens (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  opener_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists conversation_opens_opener_idx
  on public.conversation_opens (opener_id, created_at desc);

alter table public.conversation_opens enable row level security;


create or replace function public.get_or_create_conversation(other uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  lo uuid;
  hi uuid;
  conv uuid;
  v_hour int;
  v_day  int;
  v_created boolean := false;
begin
  if me is null then raise exception 'Not authenticated'; end if;
  if other is null or other = me then raise exception 'Invalid recipient'; end if;
  if not exists (select 1 from public.profiles where id = other) then
    raise exception 'Recipient not found';
  end if;
  if not public.can_direct_message(me, other) then
    raise exception 'This member is not accepting direct messages.'
      using errcode = 'check_violation';
  end if;

  if me < other then lo := me; hi := other; else lo := other; hi := me; end if;

  select id into conv from public.conversations where user_a = lo and user_b = hi;
  if conv is not null then
    return conv;
  end if;

  select count(*) into v_hour
    from public.conversation_opens
   where opener_id = me
     and created_at > now() - interval '1 hour';

  if v_hour >= public.chat_new_conversations_per_hour() then
    raise exception
      'You have started too many new conversations in the past hour. Please try again later.'
      using errcode = 'check_violation';
  end if;

  select count(*) into v_day
    from public.conversation_opens
   where opener_id = me
     and created_at > now() - interval '1 day';

  if v_day >= public.chat_new_conversations_per_day() then
    raise exception
      'You have reached the daily limit for starting new conversations. Please try again tomorrow.'
      using errcode = 'check_violation';
  end if;

  insert into public.conversations (user_a, user_b)
  values (lo, hi)
  on conflict (user_a, user_b) do nothing
  returning id into conv;

  v_created := conv is not null;

  if not v_created then
    select id into conv from public.conversations where user_a = lo and user_b = hi;
  else
    insert into public.conversation_opens (conversation_id, opener_id)
    values (conv, me);
  end if;

  return conv;
end;
$$;

revoke all on function public.get_or_create_conversation(uuid) from public;
grant execute on function public.get_or_create_conversation(uuid) to authenticated;


create table if not exists public.conversation_reports (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 2000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz
);

create index if not exists conversation_reports_status_idx
  on public.conversation_reports (status, created_at desc);

create index if not exists conversation_reports_reporter_idx
  on public.conversation_reports (reporter_id, created_at desc);

create unique index if not exists conversation_reports_one_open_idx
  on public.conversation_reports (conversation_id, reporter_id)
  where status = 'open';

alter table public.conversation_reports enable row level security;

drop policy if exists "reporter reads own reports" on public.conversation_reports;
create policy "reporter reads own reports"
  on public.conversation_reports for select
  using (reporter_id = auth.uid());

drop policy if exists "admins read all reports" on public.conversation_reports;
create policy "admins read all reports"
  on public.conversation_reports for select
  using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );



create or replace function public.report_conversation(
  p_conversation uuid,
  p_reason text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  v_reason text := btrim(coalesce(p_reason, ''));
  v_today int;
  v_id uuid;
begin
  if me is null then raise exception 'Not authenticated'; end if;

  if not exists (
    select 1 from public.conversations c
     where c.id = p_conversation
       and (c.user_a = me or c.user_b = me)
  ) then
    raise exception 'Conversation not found';
  end if;

  if v_reason = '' then
    raise exception 'Please describe what is wrong with this conversation.'
      using errcode = 'check_violation';
  end if;

  v_reason := left(v_reason, 2000);

  if exists (
    select 1 from public.conversation_reports
     where conversation_id = p_conversation
       and reporter_id = me
       and status = 'open'
  ) then
    raise exception 'You have already reported this conversation. Our team is reviewing it.'
      using errcode = 'check_violation';
  end if;

  select count(*) into v_today
    from public.conversation_reports
   where reporter_id = me
     and created_at > now() - interval '1 day';

  if v_today >= public.chat_reports_per_day() then
    raise exception 'You have submitted too many reports today. Please try again tomorrow.'
      using errcode = 'check_violation';
  end if;

  insert into public.conversation_reports (conversation_id, reporter_id, reason)
  values (p_conversation, me, v_reason)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.report_conversation(uuid, text) from public;
grant execute on function public.report_conversation(uuid, text) to authenticated;

create or replace function public.have_i_reported_conversation(p_conversation uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_reports r
     where r.conversation_id = p_conversation
       and r.reporter_id = auth.uid()
       and r.status = 'open'
  );
$$;

revoke all on function public.have_i_reported_conversation(uuid) from public;
grant execute on function public.have_i_reported_conversation(uuid) to authenticated;


create or replace function public.notify_conversation_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipient uuid;
  v_sender    text;
  v_preview   text;
  v_link      text;
begin
  if coalesce(new.msg_type, 'text') not in ('text', 'image') then
    return new;
  end if;

  select case when c.user_a = new.sender_id then c.user_b else c.user_a end
    into v_recipient
    from public.conversations c
   where c.id = new.conversation_id
     and c.conversation_type = 'direct'
     and new.sender_id in (c.user_a, c.user_b);

  if v_recipient is null or v_recipient = new.sender_id then
    return new;
  end if;

  select coalesce(nullif(btrim(p.display_name), ''), '@' || p.username, 'Someone')
    into v_sender
    from public.profiles p
   where p.id = new.sender_id;

  v_preview := case
    when new.msg_type = 'image' and coalesce(btrim(new.body), '') = '' then 'Sent a photo'
    when new.msg_type = 'image' then 'Photo · ' || left(new.body, 100)
    else left(coalesce(new.body, ''), 120)
  end;

  v_link := '/chats?c=' || new.conversation_id::text;

  update public.notifications
     set title      = coalesce(v_sender, 'New message'),
         body       = v_preview,
         created_at = new.created_at
   where user_id = v_recipient
     and type = 'message'
     and link = v_link
     and read_at is null;

  if not found then
    perform public._notify(
      v_recipient,
      'message',
      coalesce(v_sender, 'New message'),
      v_preview,
      v_link
    );
  end if;

  return new;
end;
$$;

revoke all on function public.notify_conversation_message() from public;

drop trigger if exists messages_notify_recipient on public.messages;
create trigger messages_notify_recipient
  after insert on public.messages
  for each row execute function public.notify_conversation_message();


notify pgrst, 'reload schema';
