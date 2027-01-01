alter table public.academy_skills
  alter column marks drop not null,
  add column rank_override text check(rank_override in ('Novice','Advanced','Expert','Master'));

create table public.member_links (
  id uuid primary key references public.profiles(id) on delete cascade,
  links text[] not null check(cardinality(links)<=5 and length(array_to_string(links,','))<=2000)
);
alter table public.member_links enable row level security;
revoke all on public.member_links from public,anon,authenticated;
grant select,insert,update on public.member_links to authenticated;
create policy manage_links on public.member_links for all to authenticated
using(id=auth.uid()) with check(id=auth.uid());

create function public.member_card(handle text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('username',p.username,'display_name',p.display_name,
    'avatar_url',p.avatar_url,'links',l.links)
  from public.profiles p join public.member_links l using(id)
  where p.username=handle limit 1
$$;
revoke all on function public.member_card(text) from public;
grant execute on function public.member_card(text) to anon,authenticated;

create function public.my_builder_contacts() returns table(
 username text, display_name text, sent bigint, last_contact timestamptz)
language sql stable security invoker set search_path = public as $$
 select p.username::text,p.display_name::text,count(*),max(m.created_at)
 from public.messages m join public.conversations c on c.id=m.conversation_id
 join public.builder_profiles b on b.id=case when c.user_a=auth.uid() then c.user_b else c.user_a end
 join public.profiles p on p.id=b.id
 where m.sender_id=auth.uid() and auth.uid() in(c.user_a,c.user_b)
 and c.conversation_type='direct' and coalesce(m.msg_type,'text') <> 'system'
 group by p.id,p.username,p.display_name order by max(m.created_at) desc
$$;
revoke all on function public.my_builder_contacts() from public,anon;
grant execute on function public.my_builder_contacts() to authenticated;
