begin;
create function public.my_message_limit() returns integer
language sql stable security definer set search_path='' as $$
 select coalesce(max(case action when 'Premium' then 4000 when 'Boost' then 2500 end),1000)
 from public.bp_events where person=auth.uid() and expires>now()
$$;
revoke all on function public.my_message_limit() from public,anon;
grant execute on function public.my_message_limit() to authenticated;

create function public.check_message_limit() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.sender_id=auth.uid() and new.msg_type='text' and char_length(new.body)>public.my_message_limit() then
   raise exception 'Message too long';
 end if;
 return new;
end $$;
create trigger check_message_limit before insert or update of body,msg_type on public.messages
 for each row execute function public.check_message_limit();

create policy profile_video_read on storage.objects for select to authenticated
 using(bucket_id='catalog-video' and name=auth.uid()::text||'-background.mp4');
create policy profile_video_insert on storage.objects for insert to authenticated
 with check(bucket_id='catalog-video' and name=auth.uid()::text||'-background.mp4' and public.can_upload_catalog_video());
create policy profile_video_change on storage.objects for update to authenticated
 using(bucket_id='catalog-video' and name=auth.uid()::text||'-background.mp4')
 with check(bucket_id='catalog-video' and name=auth.uid()::text||'-background.mp4' and public.can_upload_catalog_video());
create policy profile_video_remove on storage.objects for delete to authenticated
 using(bucket_id='catalog-video' and name=auth.uid()::text||'-background.mp4');


create function public.profile_video_version(p_builder uuid) returns timestamptz
language sql stable security definer set search_path='' as $$
 select o.updated_at from storage.objects o
 where o.bucket_id='catalog-video' and o.name=p_builder::text||'-background.mp4'
 and exists(select from public.builder_profiles where id=p_builder and is_hidden is not true)
 and exists(select from public.bp_events where person=p_builder and action='Premium' and expires>now())
$$;
grant execute on function public.profile_video_version(uuid) to anon,authenticated;
commit;
