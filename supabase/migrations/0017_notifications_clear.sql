
drop policy if exists "owner deletes own notifications" on public.notifications;
create policy "owner deletes own notifications"
  on public.notifications for delete
  using (user_id = auth.uid());

notify pgrst, 'reload schema';
