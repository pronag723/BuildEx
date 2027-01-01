begin;
create function public.admin_partner(p_builder uuid, p_days integer default null)
returns timestamptz language plpgsql security definer set search_path='' as $$
declare
  until_at timestamptz;
begin
  if not exists(select from public.profiles where id=auth.uid() and is_admin)
    or auth.uid()=p_builder or not exists(select from public.builder_profiles where id=p_builder)
    then raise exception 'Forbidden'; end if;
  perform pg_advisory_xact_lock(hashtext('bp:'||p_builder::text));
  if p_days is not null then
    if p_days not between 0 and 3650 then raise exception 'Invalid duration'; end if;
    update public.bp_events set expires=now()
      where person=p_builder and action='Partner' and expires>now();
    if p_days>0 then
      insert into public.bp_events(person,season,action,amount,expires)
      values(p_builder,date_trunc('quarter',now() at time zone 'UTC')::date,'Partner',0,now()+make_interval(days=>p_days));
    end if;
  end if;
  select max(expires) into until_at from public.bp_events
    where person=p_builder and action='Partner' and expires>now();
  return until_at;
end $$;
revoke all on function public.admin_partner(uuid,integer) from public,anon;
grant execute on function public.admin_partner(uuid,integer) to authenticated;
commit;
