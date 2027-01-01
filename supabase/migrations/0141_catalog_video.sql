begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('catalog-video','catalog-video',true,31457280,array['video/mp4']);

create function public.can_upload_catalog_video() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.bp_events e join public.builder_profiles b on b.id=e.person
 where e.person=auth.uid() and e.action='Premium' and e.expires>now() and b.is_hidden is not true)
$$;
revoke all on function public.can_upload_catalog_video() from public,anon;
grant execute on function public.can_upload_catalog_video() to authenticated;
create policy catalog_video_read on storage.objects for select to authenticated
 using(bucket_id='catalog-video' and name=auth.uid()::text||'.mp4');
create policy catalog_video_insert on storage.objects for insert to authenticated
 with check(bucket_id='catalog-video' and name=auth.uid()::text||'.mp4' and public.can_upload_catalog_video());
create policy catalog_video_change on storage.objects for update to authenticated
 using(bucket_id='catalog-video' and name=auth.uid()::text||'.mp4')
 with check(bucket_id='catalog-video' and name=auth.uid()::text||'.mp4' and public.can_upload_catalog_video());
create policy catalog_video_remove on storage.objects for delete to authenticated
 using(bucket_id='catalog-video' and name=auth.uid()::text||'.mp4');

create function public.catalog_videos() returns table(person uuid,version timestamptz)
language sql stable security definer set search_path='' as $$
 select b.id,o.updated_at from public.builder_profiles b join storage.objects o
 on o.bucket_id='catalog-video' and o.name=b.id::text||'.mp4'
 where b.is_hidden is not true and b.is_available and exists(
 select from public.bp_events e where e.person=b.id and e.action='Premium' and e.expires>now())
$$;
grant execute on function public.catalog_videos() to anon,authenticated;
commit;
