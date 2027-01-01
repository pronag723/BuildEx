-- Catalog opt-out does not change moderation flags or direct profile access.
create or replace function public.set_my_catalog_visibility(p_visible boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid();
begin
  if me is null or p_visible is null then raise exception 'invalid_request'; end if;
  if p_visible and not exists (
    select from public.profiles p where p.id=me and p.username is not null
      and p.onboarding_completed_at is not null and exists (
        select from public.portfolio_images i
        left join public.works w on w.id=i.work_id
        where i.builder_id=me and w.removed_at is null
      )
  ) then raise exception 'incomplete_listing'; end if;
  update public.builder_profiles
    set availability_status=case when p_visible then 'available' else 'busy' end,
        is_available=p_visible
    where id=me and is_hidden=false;
  if not found then raise exception 'listing_unavailable'; end if;
  return p_visible;
end;
$$;
revoke all on function public.set_my_catalog_visibility(boolean) from public,anon;
grant execute on function public.set_my_catalog_visibility(boolean) to authenticated;
notify pgrst,'reload schema';
