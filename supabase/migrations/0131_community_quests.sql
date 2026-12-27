begin;
create or replace function public.bp_shop(p_action text default null) returns jsonb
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
 for item in
 with topics as (
   select kind, count(*) n from public.forum_topics
   where author_id=me and hidden_at is null and created_at between start_day and now()
   group by kind
 ), counts(code,n) as (
   select kind,n from topics
   union all select 'answers',count(distinct t.id)
     from public.forum_replies r join public.forum_topics t on t.id=r.topic_id
     where r.author_id=me and t.author_id<>me and t.kind='question'
       and r.hidden_at is null and t.hidden_at is null and r.created_at between start_day and now()
   union all select 'helpful',count(distinct h.user_id)
     from public.forum_replies r join public.forum_topics t on t.id=r.topic_id
     join public.forum_helpful h on h.target_type='reply' and h.target_id=r.id
     where r.author_id=me and h.user_id<>me and r.hidden_at is null and t.hidden_at is null
       and h.created_at between start_day and now()
   union all select 'likes',count(distinct l.work_id)
     from public.work_likes l join public.works w on w.id=l.work_id
     where l.user_id=me and w.builder_id<>me and w.removed_at is null
       and l.created_at between start_day and now()
   union all select 'favorites',count(distinct f.builder_id)
     from public.favorites f where f.user_id=me and f.builder_id<>me
       and f.created_at between start_day and now()
 )
 select q.code,coalesce(q.progress,c.n,0) as n,q.goal,q.reward
 from (values
   (1,'publish',builds,3,100),(2,'collection',builds,6,150),(3,'review',reviews,1,100),
   (4,'showcase',null,1,60),
   (5,'library',null,1,80),
   (6,'guide',null,1,80),
   (7,'question',null,1,20),
   (8,'idea',null,1,20),
   (9,'answers',null,3,50),
   (10,'helpful',null,2,70),
   (11,'likes',null,5,25),
   (12,'favorites',null,3,25)
 ) as q(pos,code,progress,goal,reward)
 left join counts c on c.code=q.code order by q.pos
 loop
  select exists(select from public.bp_events where person=me and season=start_day and action=item.code) into claimed;
  if p_action=item.code and not claimed and item.n>=item.goal then
   insert into public.bp_events(person,season,action,amount) values(me,start_day,item.code,item.reward);
   wallet:=wallet+item.reward;
   claimed:=true;
   processed:=true;
  end if;
  quests:=quests||jsonb_build_object('code',item.code,'progress',least(item.n,item.goal),'goal',item.goal,'reward',item.reward,'claimed',claimed);
 end loop;
 for item in select * from (values ('Boost',750,7),('Premium',3000,15),('Partner',5000,30)) as o(code,cost,days) loop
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
commit;
