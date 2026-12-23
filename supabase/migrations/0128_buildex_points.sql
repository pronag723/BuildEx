begin;
create table public.bp_events (
  person uuid references public.profiles(id) on delete cascade not null,
  season date not null,
  action text not null,
  amount integer not null,
  created_at timestamptz not null default now(),
  expires timestamptz
);
create unique index bp_once on public.bp_events(person,season,action) where amount>0;
create index bp_person on public.bp_events(person,action,expires);
alter table public.bp_events enable row level security;
revoke all on public.bp_events from public,anon,authenticated;

create function public.bp_catalog() returns table(person uuid,rank_name text,perks text[])
language sql stable security definer set search_path='' as $$
 with works as (
  select w.builder_id,count(*) n from public.works w where w.removed_at is null
  and exists(select from public.portfolio_images i where i.work_id=w.id) group by 1
 ), reviews as (
  select builder_id,count(*) n,avg(rating) score from public.builder_reviews where hidden_at is null group by 1
 )
 select b.id,case when w.n>=12 and r.n>=8 and r.score>=4.7 then 'Master'
 when w.n>=6 and r.n>=3 and r.score>=4.3 then 'Expert'
 when w.n>=3 and r.n>=1 and r.score>=4 then 'Advanced' else 'Novice' end,
 array(select e.action from public.bp_events e where e.person=b.id and e.expires>now())
 from public.builder_profiles b left join works w on w.builder_id=b.id left join reviews r on r.builder_id=b.id
 where b.is_hidden is not true
$$;

create function public.bp_shop(p_action text default null) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
 me uuid:=auth.uid();
 start_day date:=date_trunc('quarter',now())::date;
 wallet integer;
 builds integer;
 reviews integer;
 item record;
 quests jsonb:='[]';
 offers jsonb:='[]';
 until_date timestamptz;
 claimed boolean;
 processed boolean:=false;
begin
 if me is null then raise exception 'Login required'; end if;
 perform pg_advisory_xact_lock(hashtext('bp:'||me::text));
 select coalesce(sum(amount),0) into wallet from public.bp_events where person=me;
 select count(*) into builds from public.works w where w.builder_id=me and w.removed_at is null
 and w.created_at between start_day and now() and exists(select from public.portfolio_images i where i.work_id=w.id);
 select count(*) into reviews from public.builder_reviews r where r.builder_id=me and r.hidden_at is null
 and r.rating>=4 and r.created_at between start_day and now();
 for item in select * from (values ('publish',builds,3,100),('collection',builds,6,150),('review',reviews,1,100)) as q(code,n,goal,reward) loop
  select exists(select from public.bp_events where person=me and season=start_day and action=item.code) into claimed;
  if p_action=item.code and not claimed and item.n>=item.goal then
   insert into public.bp_events(person,season,action,amount) values(me,start_day,item.code,item.reward);
   wallet:=wallet+item.reward;
   claimed:=true;
   processed:=true;
  end if;
  quests:=quests||jsonb_build_object('code',item.code,'progress',least(item.n,item.goal),'goal',item.goal,'reward',item.reward,'claimed',claimed);
 end loop;
 for item in select * from (values ('Boost',750,7),('Premium',1500,30),('Partner',2500,30)) as o(code,cost,days) loop
  select max(expires) into until_date from public.bp_events where person=me and action=item.code and expires>now();
  if p_action=item.code and wallet>=item.cost and until_date is null and exists(select from public.builder_profiles where id=me and is_hidden is not true) then
   until_date:=now()+make_interval(days=>item.days);
   insert into public.bp_events(person,season,action,amount,expires) values(me,start_day,item.code,-item.cost,until_date);
   wallet:=wallet-item.cost;
   processed:=true;
  end if;
  offers:=offers||jsonb_build_object('code',item.code,'cost',item.cost,'days',item.days,'expires',until_date);
 end loop;
 if p_action is not null and not processed then raise exception 'Unavailable'; end if;
 return jsonb_build_object('balance',wallet,'season',start_day,'end',(start_day+interval '3 months')::date,
 'rank',(select rank_name from public.bp_catalog() where person=me),'quests',quests,'offers',offers);
end $$;
revoke all on function public.bp_shop(text),public.bp_catalog() from public,anon,authenticated;
grant execute on function public.bp_shop(text) to authenticated;
grant execute on function public.bp_catalog() to anon,authenticated;
commit;
