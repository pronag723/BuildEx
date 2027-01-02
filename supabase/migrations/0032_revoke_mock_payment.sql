
revoke execute on function public.mark_order_paid(uuid) from authenticated;

notify pgrst, 'reload schema';
