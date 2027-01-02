
drop policy if exists "ready build owners read assets" on storage.objects;

create policy "ready build owners read assets"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('ready_build_images', 'ready_build_worlds', 'ready_build_previews')
    and public.can_manage_ready_build((storage.foldername(name))[1])
  );

notify pgrst, 'reload schema';
