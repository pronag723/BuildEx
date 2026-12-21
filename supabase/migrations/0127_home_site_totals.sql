create or replace function public.home_site_totals()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'builders', (select count(*) from public.builder_profiles where is_hidden is not true),
    'visits', (select count(*) from public.site_visits)
  );
$$;
revoke all on function public.home_site_totals() from public;
grant execute on function public.home_site_totals() to anon, authenticated;
