begin;
create or replace function public.bp_winter(p_action text default null) returns jsonb
language plpgsql security definer set search_path='' set timezone='UTC' as $$
declare
 me uuid:=auth.uid();
 shop jsonb;
 season_start date;
 steps int;
 premium_end timestamptz;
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
 (1,'winter_gold1',50,null::text),
 (2,'winter_gold2',50,null::text),
 (3,'winter_gold3',50,null::text),
 (4,'winter_gold4',50,null::text),
 (5,'winter_flow5',0,'#256879'),
 (6,'winter_gold6',50,null::text),
 (7,'winter_gold7',50,null::text),
 (8,'winter_gold8',50,null::text),
 (9,'winter_gold9',50,null::text),
 (10,'winter_pass_compass',0,null::text),
 (11,'winter_gold11',50,null::text),
 (12,'winter_gold12',50,null::text),
 (13,'winter_gold13',50,null::text),
 (14,'winter_gold14',50,null::text),
 (15,'winter_flow15',0,'#2359A2'),
 (16,'winter_gold16',50,null::text),
 (17,'winter_gold17',50,null::text),
 (18,'winter_gold18',50,null::text),
 (19,'winter_gold19',50,null::text),
 (20,'winter_pass_mountain',0,null::text),
 (21,'winter_gold21',50,null::text),
 (22,'winter_gold22',50,null::text),
 (23,'winter_gold23',50,null::text),
 (24,'winter_gold24',50,null::text),
 (25,'winter_flow25',0,'#A84C36'),
 (26,'winter_gold26',50,null::text),
 (27,'winter_gold27',50,null::text),
 (28,'winter_gold28',50,null::text),
 (29,'winter_gold29',50,null::text),
 (30,'winter_pass_sailboat',0,null::text),
 (31,'winter_gold31',75,null::text),
 (32,'winter_gold32',75,null::text),
 (33,'winter_gold33',75,null::text),
 (34,'winter_gold34',75,null::text),
 (35,'winter_flow35',0,'#743E97'),
 (36,'winter_gold36',75,null::text),
 (37,'winter_gold37',75,null::text),
 (38,'winter_gold38',75,null::text),
 (39,'winter_gold39',75,null::text),
 (40,'winter_pass_rocket',0,null::text),
 (41,'winter_gold41',75,null::text),
 (42,'winter_gold42',75,null::text),
 (43,'winter_gold43',75,null::text),
 (44,'winter_gold44',75,null::text),
 (45,'winter_flow45',0,'#176953'),
 (46,'winter_gold46',75,null::text),
 (47,'winter_gold47',75,null::text),
 (48,'winter_gold48',75,null::text),
 (49,'winter_gold49',75,null::text),
 (50,'winter_pass_castle',0,null::text),
 (51,'winter_gold51',75,null::text),
 (52,'winter_gold52',75,null::text),
 (53,'winter_gold53',75,null::text),
 (54,'winter_gold54',75,null::text),
 (55,'winter_flow55',0,'#484690'),
 (56,'winter_gold56',100,null::text),
 (57,'winter_gold57',100,null::text),
 (58,'winter_gold58',100,null::text),
 (59,'winter_gold59',100,null::text),
 (60,'winter_pass_crown',0,null::text),
 (61,'winter_gold61',100,null::text),
 (62,'winter_gold62',100,null::text),
 (63,'winter_gold63',100,null::text),
 (64,'winter_gold64',100,null::text),
 (65,'winter_premium15',0,null::text)
 ) as r(level,code,coins,color) order by level loop
  select exists(select from public.bp_events e where e.person=me and e.action=prize.code
    and ((prize.coins=0 and prize.level<>65) or e.season=season_start)) into unlocked;
  if p_action=prize.code and not unlocked and steps>=prize.level then
   insert into public.bp_events(person,season,action,amount) values(me,season_start,prize.code,prize.coins);
   if prize.level=65 then
     select greatest(now(),max(expires))+interval '15 days' into premium_end
       from public.bp_events where person=me and action='Premium';
     insert into public.bp_events(person,season,action,amount,expires)
       values(me,season_start,'Premium',0,premium_end);
     shop:=public.bp_shop(null);
   end if;
   shop:=jsonb_set(shop,'{balance}',to_jsonb((shop->>'balance')::int+prize.coins));
   unlocked:=true;
   handled:=true;
  elsif p_action=prize.code||'_apply' and unlocked and prize.coins=0 and prize.level<>65 then
   if prize.color is not null then
    update public.builder_profiles set header_bg_kind='color',header_bg_color=prize.color where id=me;
    if not found then raise exception 'Builder required'; end if;
   else
    insert into public.profile_colors(profile_id,badge) values(me,substr(prize.code,8))
    on conflict(profile_id) do update set badge=excluded.badge;
   end if;
   handled:=true;
  end if;
  rewards:=rewards||jsonb_build_object('code',prize.code,'level',prize.level,'coins',prize.coins,'color',prize.color,'claimed',unlocked);
 end loop;
 if left(p_action,7)='winter_' and not handled then raise exception 'Locked'; end if;
 return shop||jsonb_build_object('winter',rewards,'steps',steps);
end $$;
revoke all on function public.bp_winter(text),public.check_winter_badge() from public,anon,authenticated;
grant execute on function public.bp_winter(text) to authenticated;
commit;
