
revoke insert, update on public.profiles from anon, authenticated;

grant insert (id, username, display_name, avatar_url, discord_id, role)
  on public.profiles to authenticated;

grant update (
  username, display_name, avatar_url, banner_url, bio, role,
  interests, preferred_server_type, minecraft_username,
  onboarding_completed_at, last_seen_at
) on public.profiles to authenticated;

revoke select on public.profiles from anon, authenticated;

grant select (
  id, username, display_name, avatar_url, role, bio, minecraft_username,
  created_at, banner_url, interests, preferred_server_type,
  onboarding_completed_at, is_admin, last_seen_at
) on public.profiles to anon, authenticated;

revoke insert, update on public.builder_profiles from anon, authenticated;

grant insert (
  id, tagline, pending_studio_code, tools, project_types,
  response_time_hours, availability_status, is_available,
  specialties, build_types, rates
) on public.builder_profiles to authenticated;

grant update (
  id, tagline, pending_studio_code, tools, project_types,
  response_time_hours, availability_status, is_available,
  specialties, build_types, rates
) on public.builder_profiles to authenticated;


notify pgrst, 'reload schema';
