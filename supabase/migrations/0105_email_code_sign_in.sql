


create or replace function public.strip_auth_password()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.encrypted_password := '';
  return new;
end;
$$;

comment on function public.strip_auth_password() is
  'BEFORE trigger on auth.users: BuildEx has no passwords, so none is ever stored (0105).';

revoke all on function public.strip_auth_password() from public, anon, authenticated;
grant execute on function public.strip_auth_password() to supabase_auth_admin;

drop trigger if exists users_no_password on auth.users;
create trigger users_no_password
  before insert or update of encrypted_password on auth.users
  for each row
  execute function public.strip_auth_password();

update auth.users
   set encrypted_password = ''
 where encrypted_password <> '';



create or replace function public.message_emails_global_per_day()
returns int
language sql
immutable
set search_path = public
as $$ select 60; $$;

revoke all on function public.message_emails_global_per_day() from public, anon, authenticated;
