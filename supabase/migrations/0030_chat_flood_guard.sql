
create or replace function public.enforce_message_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recent int;
begin
  select count(*)
    into v_recent
    from public.messages
   where sender_id = new.sender_id
     and created_at > now() - interval '10 seconds';

  if v_recent >= 20 then
    raise exception 'You are sending messages too quickly. Please wait a moment.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_message_rate_limit() from public;

drop trigger if exists messages_rate_limit on public.messages;
create trigger messages_rate_limit
  before insert on public.messages
  for each row execute function public.enforce_message_rate_limit();

notify pgrst, 'reload schema';
