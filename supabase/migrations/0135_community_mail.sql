create table public.community_mail (
 person uuid primary key references public.profiles(id) on delete cascade,
 seen_at timestamptz not null default now(),
 notified_at timestamptz,
 claim uuid,
 claimed_at timestamptz
);
alter table public.community_mail enable row level security;
revoke all on public.community_mail from public,anon,authenticated;
grant select(person),insert(person),update(seen_at),delete on public.community_mail to authenticated;
create policy manage_subscription on public.community_mail for all to authenticated
 using (person=auth.uid()) with check (person=auth.uid() and seen_at<=now()+interval '1 minute');

create function public.claim_community_mail(p_limit int)
returns table(email_id uuid,recipient_id uuid,recipient_email text,locale text)
language sql security definer set search_path='' as $$
 with ready as (
  select s.person,u.email,p.locale from public.community_mail s
  join public.profiles p on p.id=s.person and p.email_on_message
  join auth.users u on u.id=s.person and u.email_confirmed_at is not null and u.email is not null
  where (s.notified_at is null or s.notified_at < now()-interval '1 hour')
    and (s.claimed_at is null or s.claimed_at < now()-interval '15 minutes')
    and exists(select from public.community_chat_messages m
      where m.author_id<>s.person and m.hidden_at is null
      and m.created_at>greatest(s.seen_at,s.notified_at,now()-interval '24 hours')
      and m.created_at<now()-interval '3 minutes')
  order by s.notified_at nulls first,s.person
  limit greatest(0,least(p_limit,20)) for update of s skip locked
 )
 update public.community_mail s set claim=coalesce(s.claim,gen_random_uuid()), claimed_at=now()
 from ready r where r.person=s.person returning s.claim,s.person,r.email::text,r.locale::text
$$;
create function public.finish_community_mail(p_id uuid,p_sent boolean) returns text
language sql security definer set search_path='' as $$
 update public.community_mail set notified_at=claimed_at,claim=null,claimed_at=null
 where claim=p_id returning case when p_sent then 'sent' else 'failed' end
$$;
revoke all on function public.claim_community_mail(int),public.finish_community_mail(uuid,boolean) from public,anon,authenticated;
grant execute on function public.claim_community_mail(int),public.finish_community_mail(uuid,boolean) to service_role;
