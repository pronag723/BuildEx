begin;
create table public.chat_groups (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 60),
 color text not null check(color ~ '^#[0-9a-fA-F]{6}$'),
 created_at timestamptz not null default now()
);
create table public.chat_group_members (
 group_id uuid references public.chat_groups on delete cascade,
 person uuid references public.profiles(id) on delete cascade,
 primary key(group_id, person)
);
create index on public.chat_group_members(person);
create table public.chat_group_posts (
 id bigint generated always as identity primary key,
 group_id uuid not null references public.chat_groups on delete cascade,
 sender uuid references public.profiles(id) on delete set null,
 body text not null check(length(btrim(body)) between 1 and 4000),
 sent_at timestamptz not null default now()
);
create index on public.chat_group_posts(group_id,id desc);
alter table public.chat_groups enable row level security;
alter table public.chat_group_members enable row level security;
alter table public.chat_group_posts enable row level security;
revoke all on public.chat_groups,public.chat_group_members,public.chat_group_posts from public,anon,authenticated;

create function public.my_chat_groups() returns jsonb language sql stable security definer set search_path = public,pg_temp as $$
 select coalesce(jsonb_agg(to_jsonb(g) || jsonb_build_object('members',(
 select jsonb_agg(jsonb_build_object('id',p.id,'name',coalesce(nullif(p.display_name,''),p.username)) order by p.username)
 from chat_group_members m join profiles p on p.id=m.person where m.group_id=g.id
 )) order by g.created_at desc),'[]'::jsonb)
 from chat_groups g join chat_group_members mine on mine.group_id=g.id where mine.person=auth.uid()
$$;

create function public.create_chat_group(p_title text,p_color text,p_people uuid[]) returns uuid
language plpgsql security definer set search_path = public,pg_temp as $$
declare me uuid := auth.uid(); gid uuid; people uuid[];
begin
 if me is null or cardinality(p_people)>49 then raise exception 'Invalid group'; end if;
 select array_agg(distinct x) into people from unnest(array_append(p_people,me)) x;
 if cardinality(people)<2 or exists(select from unnest(people) a cross join unnest(people) b
 where a<b and not public.can_direct_message(a,b)) then raise exception 'Invalid members'; end if;
 perform pg_advisory_xact_lock(hashtext(me::text));
 if (select count(*) from chat_groups where owner_id=me and created_at>now()-interval '1 hour')>=5 then raise exception 'Rate limited'; end if;
 insert into chat_groups(owner_id,title,color) values(me,btrim(p_title),p_color) returning id into gid;
 insert into chat_group_members select gid,x from unnest(people) x;
 return gid;
end $$;

create function public.set_chat_group_color(p_group uuid,p_color text) returns void
language plpgsql security definer set search_path = public,pg_temp as $$
begin
 update chat_groups set color=p_color where id=p_group and owner_id=auth.uid();
 if not found then raise exception 'Forbidden'; end if;
end $$;

create function public.leave_chat_group(p_group uuid) returns void
language sql security definer set search_path = public,pg_temp as $$
 delete from chat_group_members where person=auth.uid() and group_id=p_group
 and exists(select from chat_groups where id=p_group and owner_id<>auth.uid())
$$;

create function public.chat_group_feed(p_group uuid,p_before bigint default null) returns setof public.chat_group_posts
language sql stable security definer set search_path = public,pg_temp as $$
 select p.* from chat_group_posts p join chat_group_members m on m.group_id=p.group_id
 where m.person=auth.uid() and p.group_id=p_group and (p_before is null or p.id<p_before)
 order by p.id desc limit 100
$$;
create function public.send_chat_group_post(p_group uuid,p_body text) returns void
language plpgsql security definer set search_path = public,pg_temp as $$
declare me uuid:=auth.uid();
begin
 if me is null or not exists(select from chat_group_members where group_id=p_group and person=me)
 or exists(select from chat_group_members where group_id=p_group and person<>me and not public.can_direct_message(me,person))
 then raise exception 'Forbidden'; end if;
 perform pg_advisory_xact_lock(hashtext(me::text));
 if (select count(*) from chat_group_posts where sender=me and sent_at>now()-interval '10 seconds')>=10 then raise exception 'Rate limited'; end if;
 insert into chat_group_posts(group_id,sender,body) values(p_group,me,btrim(p_body));
end $$;
create index on public.chat_group_posts(sender,sent_at);
revoke execute on function public.my_chat_groups(),public.create_chat_group(text,text,uuid[]),public.set_chat_group_color(uuid,text),public.leave_chat_group(uuid),public.chat_group_feed(uuid,bigint),public.send_chat_group_post(uuid,text) from public,anon;
grant execute on function public.my_chat_groups(),public.create_chat_group(text,text,uuid[]),public.set_chat_group_color(uuid,text),public.leave_chat_group(uuid),public.chat_group_feed(uuid,bigint),public.send_chat_group_post(uuid,text) to authenticated;
commit;
