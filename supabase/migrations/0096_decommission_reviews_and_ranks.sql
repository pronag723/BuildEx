


do $$ begin revoke execute on function public.leave_review(uuid, int, text) from public, anon, authenticated; exception when undefined_function then null; end $$;


notify pgrst, 'reload schema';
