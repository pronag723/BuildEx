


do $$ begin revoke execute on function public.admin_create_studio(text, text, text, text, int, int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_update_studio(uuid, text, text, text, int, int) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_set_studio_status(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_create_studio_code(uuid, text, int, timestamptz) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_set_code_status(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_mark_override_paid(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_create_studio_moderator_invite(text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_set_studio_moderator_invite_status(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_configure_managed_studio(uuid, int, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_list_managed_studios() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_list_studio_balances() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.admin_recover_studio_owner(uuid, uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.redeem_studio_code(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.validate_studio_code(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.finalize_studio_code() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.create_studio_employee_code(text, int, timestamptz) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.set_studio_employee_code_status(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.delete_studio_employee_code(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.validate_studio_employee_code(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.validate_studio_moderator_invite(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.complete_studio_registration(text, text, text, text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.complete_studio_registration_with_about(text, text, text, text, text, jsonb) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.complete_studio_employee_registration(text, text, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.complete_pending_studio_employee_registration() from public, anon, authenticated; exception when undefined_function then null; end $$;



do $$ begin revoke execute on function public.update_my_studio(text, text, text, jsonb, int, boolean, text, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.update_my_studio_about(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.set_my_studio_accepting_orders(boolean) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.set_my_studio_availability(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_my_managed_studio() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_my_studio_leave_eligibility() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.leave_my_studio() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_my_studio_delete_eligibility() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.remove_studio_employee(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.remove_studio_employee(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.search_independent_builders(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.search_independent_builders_v2(text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.create_studio_builder_invitation(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.create_studio_builder_invitation_v2(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.respond_to_studio_builder_invitation(uuid, text) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.cancel_studio_builder_invitation(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.list_my_studio_builder_invitations() from public, anon, authenticated; exception when undefined_function then null; end $$;
do $$ begin revoke execute on function public.get_or_create_studio_conversation(uuid) from public, anon, authenticated; exception when undefined_function then null; end $$;


notify pgrst, 'reload schema';
