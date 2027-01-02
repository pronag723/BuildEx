
create or replace function public.delete_incomplete_registration()
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_completed timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  select onboarding_completed_at into v_completed
  from public.profiles
  where id = auth.uid();

  if v_completed is not null then
    return false;
  end if;

  delete from auth.users where id = auth.uid();
  return true;
end;
$$;

revoke all on function public.delete_incomplete_registration() from public;
grant execute on function public.delete_incomplete_registration() to authenticated;

notify pgrst, 'reload schema';
