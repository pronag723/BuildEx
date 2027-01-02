
drop policy if exists "studio moderator reads invitations" on public.studio_builder_invitations;
create policy "studio moderator reads invitations"
  on public.studio_builder_invitations for select to authenticated
  using (public.is_studio_moderator(studio_id));

notify pgrst, 'reload schema';
