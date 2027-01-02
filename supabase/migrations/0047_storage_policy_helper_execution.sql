grant execute on function public.is_studio_order_moderator(uuid) to authenticated;

notify pgrst, 'reload schema';
