
create or replace function public._purge_user_storage(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from storage.objects
   where bucket_id in ('avatars', 'banners', 'portfolios')
     and (storage.foldername(name))[1] = p_uid::text;

  delete from storage.objects
   where bucket_id in ('deliverables', 'order_previews')
     and (storage.foldername(name))[1] in (
       select o.id::text
         from public.orders o
        where o.buyer_id = p_uid or o.builder_id = p_uid
     );
end;
$$;

revoke all on function public._purge_user_storage(uuid) from public;

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  perform public._purge_user_storage(v_uid);
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

create or replace function public.delete_incomplete_registration()
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_completed timestamptz;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select onboarding_completed_at into v_completed
  from public.profiles
  where id = v_uid;

  if v_completed is not null then
    return false;
  end if;

  perform public._purge_user_storage(v_uid);
  delete from auth.users where id = v_uid;
  return true;
end;
$$;

revoke all on function public.delete_incomplete_registration() from public;
grant execute on function public.delete_incomplete_registration() to authenticated;

notify pgrst, 'reload schema';
