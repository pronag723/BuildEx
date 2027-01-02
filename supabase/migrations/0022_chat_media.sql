
insert into storage.buckets (id, name, public)
values ('chat-media', 'chat-media', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Chat media is publicly readable" on storage.objects;
create policy "Chat media is publicly readable"
  on storage.objects for select
  using (bucket_id = 'chat-media');

drop policy if exists "Users write own chat media" on storage.objects;
create policy "Users write own chat media"
  on storage.objects for insert
  with check (
    bucket_id = 'chat-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users update own chat media" on storage.objects;
create policy "Users update own chat media"
  on storage.objects for update
  using (
    bucket_id = 'chat-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users delete own chat media" on storage.objects;
create policy "Users delete own chat media"
  on storage.objects for delete
  using (
    bucket_id = 'chat-media'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

alter table public.messages drop constraint if exists messages_msg_type_check;
alter table public.messages
  add constraint messages_msg_type_check
  check (msg_type in ('text', 'order_event', 'image'));

alter table public.messages drop constraint if exists messages_body_check;
alter table public.messages
  add constraint messages_body_check
  check (
    (msg_type = 'text' and char_length(body) between 1 and 4000)
    or (msg_type <> 'text' and char_length(body) between 0 and 4000)
  );

notify pgrst, 'reload schema';
