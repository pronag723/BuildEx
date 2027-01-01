begin;
create table public.bp_cycle_progress (
 person uuid references auth.users(id) on delete cascade,
 season date not null,
 cycle_start timestamptz not null,
 code text not null,
 best integer not null check(best>=0),
 primary key(person,season,cycle_start,code)
);
alter table public.bp_cycle_progress enable row level security;
revoke all on public.bp_cycle_progress from public,anon,authenticated;
create or replace function public.bp_shop(p_action text default null) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
 me uuid:=auth.uid();
 start_day date:=date_trunc('quarter',now())::date;
 wallet integer;
 period_len interval:=interval '252 hours';
 current_cycle timestamptz:=date_bin(period_len,now(),start_day::timestamptz);
 levels integer;
 item record;
 quests jsonb:='[]';
 offers jsonb:='[]';
 until_date timestamptz;

 processed boolean:=false;
begin
 if me is null then raise exception 'Login required'; end if;
 perform pg_advisory_xact_lock(hashtext('bp:'||me::text));
 select coalesce(sum(amount),0) into wallet from public.bp_events where person=me;
 -- Rebuild all elapsed cycles so returning users also earn offline progress.
 with activity(code,at_time) as (
   select 'publish',w.created_at from public.works w
    where w.builder_id=me and w.removed_at is null and w.created_at between start_day and now()
      and exists(select from public.portfolio_images i where i.work_id=w.id)
   union all select 'review',r.created_at from public.builder_reviews r
    where r.builder_id=me and r.hidden_at is null and r.rating>=4 and r.created_at between start_day and now()
   union all select 'answers',min(r.created_at) from public.forum_replies r
    join public.forum_topics t on t.id=r.topic_id
    where r.author_id=me and t.author_id<>me and t.kind='question'
      and r.hidden_at is null and t.hidden_at is null and r.created_at between start_day and now()
    group by t.id,date_bin(period_len,r.created_at,start_day::timestamptz)
   union all select 'likes',l.created_at from public.work_likes l join public.works w on w.id=l.work_id
    where l.user_id=me and w.builder_id<>me and w.removed_at is null and l.created_at between start_day and now()
   union all select 'favorites',f.created_at from public.favorites f
    where f.user_id=me and f.builder_id<>me and f.created_at between start_day and now()
 )
 insert into public.bp_cycle_progress as saved(person,season,cycle_start,code,best)
 select me,start_day,date_bin(period_len,at_time,start_day::timestamptz),code,count(*)::int
 from activity group by 3,4
 on conflict(person,season,cycle_start,code) do update set best=excluded.best where excluded.best>saved.best;

 with goals(pos,code,targets) as (values
   (1,'publish',array[3,9,15]),(2,'likes',array[5,15,30]),(3,'answers',array[1,3,6]),
   (4,'favorites',array[2,5,10]),(5,'review',array[1,2,3])
 ), totals as (
   select g.pos,g.code,g.targets,coalesce(max(p.best) filter(where p.cycle_start=current_cycle),0) as n,
     count(*) filter(where p.best>=threshold) as earned
   from goals g cross join lateral unnest(g.targets) as target(threshold)
   left join public.bp_cycle_progress p on p.person=me and p.season=start_day and p.code=g.code
   group by g.pos,g.code,g.targets
 )
 select jsonb_agg(jsonb_build_object('code',code,'progress',least(n,targets[3]),'targets',targets) order by pos),
   least(65,sum(earned))::int into quests,levels from totals;
 for item in select * from (values ('Boost',750,7),('Premium',3000,15)) as o(code,cost,days) loop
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
 'steps',levels,'resetAt',least(current_cycle+period_len,start_day::timestamptz+interval '3 months'),
 'rank',(select rank_name from public.bp_catalog() where person=me),'quests',quests,'offers',offers);
end $$;

create or replace function public.bp_winter(p_action text default null) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
 me uuid:=auth.uid();
 shop jsonb;
 season_start date;
 steps int;
 prize record;
 unlocked boolean;
 rewards jsonb:='[]';
 handled boolean:=false;
begin
 -- bp_shop takes the per-user transaction lock before reading progress.
 shop:=public.bp_shop(case when left(p_action,7)='winter_' then null else p_action end);
 season_start:=(shop->>'season')::date;
 steps:=(shop->>'steps')::int;

 for prize in select * from (values
 (1,'winter_start',50,null::text),(2,'winter_frost',0,'#4279BA'),
 (3,'winter_pine',0,null),(4,'winter_bonus',100,null),
 (5,'winter_aurora',0,'#386D67'),(6,'winter_snowflake',0,null),
 (7,'winter_depths',0,'#205987'),(8,'winter_cache',150,null),
 (9,'winter_coins9',50,null),(10,'winter_tone9',0,'#28475A'),(11,'winter_pass_compass',0,null),
 (12,'winter_coins12',50,null),(13,'winter_tone12',0,'#3E537D'),(14,'winter_pass_mountain',0,null),
 (15,'winter_coins15',50,null),(16,'winter_tone15',0,'#245848'),(17,'winter_pass_tent',0,null),
 (18,'winter_coins18',50,null),(19,'winter_tone18',0,'#675275'),(20,'winter_pass_feather',0,null),
 (21,'winter_coins21',75,null),(22,'winter_tone21',0,'#296D83'),(23,'winter_pass_bird',0,null),
 (24,'winter_coins24',75,null),(25,'winter_tone24',0,'#163F62'),(26,'winter_pass_anchor',0,null),
 (27,'winter_coins27',75,null),(28,'winter_tone27',0,'#156269'),(29,'winter_pass_fish',0,null),
 (30,'winter_coins30',75,null),(31,'winter_tone30',0,'#86536D'),(32,'winter_pass_shell',0,null),
 (33,'winter_coins33',100,null),(34,'winter_tone33',0,'#34549D'),(35,'winter_pass_sailboat',0,null),
 (36,'winter_coins36',100,null),(37,'winter_tone36',0,'#944825'),(38,'winter_pass_sun',0,null),
 (39,'winter_coins39',100,null),(40,'winter_tone39',0,'#453677'),(41,'winter_pass_telescope',0,null),
 (42,'winter_coins42',100,null),(43,'winter_tone42',0,'#373464'),(44,'winter_pass_orbit',0,null),
 (45,'winter_coins45',125,null),(46,'winter_tone45',0,'#794054'),(47,'winter_pass_rocket',0,null),
 (48,'winter_coins48',125,null),(49,'winter_tone48',0,'#30274D'),(50,'winter_pass_eclipse',0,null),
 (51,'winter_coins51',125,null),(52,'winter_tone51',0,'#505B75'),(53,'winter_pass_satellite',0,null),
 (54,'winter_coins54',125,null),(55,'winter_tone54',0,'#604736'),(56,'winter_pass_castle',0,null),
 (57,'winter_coins57',150,null),(58,'winter_tone57',0,'#395462'),(59,'winter_pass_shield',0,null),
 (60,'winter_coins60',150,null),(61,'winter_tone60',0,'#653243'),(62,'winter_pass_sword',0,null),
 (63,'winter_coins63',150,null),(64,'winter_tone63',0,'#896622'),(65,'winter_pass_crown',0,null)
 ) as r(level,code,coins,color) order by level loop
  select exists(select from public.bp_events e where e.person=me and e.action=prize.code
    and (prize.coins=0 or e.season=season_start)) into unlocked;
  if p_action=prize.code and not unlocked and steps>=prize.level then
   insert into public.bp_events(person,season,action,amount) values(me,season_start,prize.code,prize.coins);
   shop:=jsonb_set(shop,'{balance}',to_jsonb((shop->>'balance')::int+prize.coins));
   unlocked:=true;
   handled:=true;
  elsif p_action=prize.code||'_apply' and unlocked and prize.coins=0 then
   if prize.color is not null then
    update public.builder_profiles set header_bg_kind='color',header_bg_color=prize.color where id=me;
    if not found then raise exception 'Builder required'; end if;
   else
    insert into public.profile_colors(profile_id,badge) values(me,substr(prize.code,8))
    on conflict(profile_id) do update set badge=excluded.badge;
   end if;
   handled:=true;
  end if;
  if unlocked then steps:=greatest(steps,coalesce((select prize.level from public.bp_events e where e.person=me and e.action=prize.code and e.season=season_start limit 1),0)); end if;
  rewards:=rewards||jsonb_build_object('code',prize.code,'level',prize.level,'coins',prize.coins,'color',prize.color,'claimed',unlocked);
 end loop;
 if left(p_action,7)='winter_' and not handled then raise exception 'Locked'; end if;
 return shop||jsonb_build_object('winter',rewards,'steps',steps);
end $$;
revoke all on function public.bp_winter(text),public.check_winter_badge() from public,anon,authenticated;
grant execute on function public.bp_winter(text) to authenticated;
commit;
