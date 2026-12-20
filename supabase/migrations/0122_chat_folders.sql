-- Personal inbox state. Never remove the other participant's messages or order records.
begin;
create table if not exists public.chat_folders (
  user_id uuid not null references public.profiles(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  archived boolean not null default false,
  cleared_through timestamptz,
  primary key(user_id, conversation_id)
);
alter table public.chat_folders enable row level security;
revoke all on public.chat_folders from public, anon, authenticated;
grant select on public.chat_folders to authenticated;
drop policy if exists read_own_folders on public.chat_folders;
create policy read_own_folders on public.chat_folders for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.change_chat_folder(p_chat uuid, p_action text, p_last timestamptz)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  latest timestamptz;
begin
  if me is null or p_action is null or p_action not in ('archive','restore','delete') then
    raise exception 'Invalid chat action';
  end if;
  perform 1 from public.conversations c where c.id=p_chat
    and c.conversation_type='direct' and me in (c.user_a,c.user_b) for update;
  if not found then raise exception 'Conversation unavailable'; end if;
  if p_action='delete' then
    select max(m.created_at) into latest from public.messages m where m.conversation_id=p_chat;
    if latest is distinct from p_last then raise exception 'CHAT_CHANGED'; end if;
    insert into public.conversation_reads (conversation_id,user_id,last_read_at)
      values (p_chat,me,coalesce(latest,now()))
      on conflict (conversation_id,user_id) do update
      set last_read_at=greatest(conversation_reads.last_read_at,excluded.last_read_at);
  end if;
  insert into public.chat_folders(user_id,conversation_id,archived,cleared_through)
    values (me,p_chat,p_action='archive',case when p_action='delete' then coalesce(latest,now()) end)
    on conflict (user_id,conversation_id) do update set archived=excluded.archived,
      cleared_through=coalesce(excluded.cleared_through,chat_folders.cleared_through);
end $$;

create or replace function public.my_chat_inbox()
returns setof jsonb language sql stable security invoker set search_path = public, pg_temp as $$
  select to_jsonb(c) || jsonb_build_object('archived', coalesce(f.archived,false))
  from public.list_my_conversations() c
  left join public.chat_folders f on f.conversation_id=c.conversation_id and f.user_id=auth.uid()
  where f.cleared_through is null or c.last_message_at > f.cleared_through
  order by c.last_message_at desc nulls last;
$$;

create or replace function public.my_chat_history(p_chat uuid)
returns setof public.messages language sql stable security invoker set search_path = public, pg_temp as $$
  select m.* from public.messages m
  where m.conversation_id=p_chat and m.created_at > coalesce((
    select f.cleared_through from public.chat_folders f
    where f.user_id=auth.uid() and f.conversation_id=p_chat
  ),'-infinity'::timestamptz) order by m.created_at,m.id;
$$;
revoke all on function public.change_chat_folder(uuid,text,timestamptz), public.my_chat_inbox(), public.my_chat_history(uuid) from public, anon;
grant execute on function public.change_chat_folder(uuid,text,timestamptz), public.my_chat_inbox(), public.my_chat_history(uuid) to authenticated;
commit;
