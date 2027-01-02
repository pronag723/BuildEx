
grant select (about) on public.studios to anon, authenticated;

notify pgrst, 'reload schema';
