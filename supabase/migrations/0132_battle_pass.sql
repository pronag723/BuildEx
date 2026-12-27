begin;
alter table public.profile_colors drop constraint profile_colors_badge_check;
alter table public.profile_colors add constraint profile_colors_badge_check
 check (badge in ('gem','moon','flame','sparkles','snowflake','pine','pass_compass','pass_mountain','pass_tent','pass_feather','pass_bird','pass_anchor','pass_fish','pass_shell','pass_sailboat','pass_sun','pass_telescope','pass_orbit','pass_rocket','pass_eclipse','pass_satellite','pass_castle','pass_shield','pass_sword','pass_crown'));

create or replace function public.check_winter_badge() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.badge in ('snowflake','pine','pass_compass','pass_mountain','pass_tent','pass_feather','pass_bird','pass_anchor','pass_fish','pass_shell','pass_sailboat','pass_sun','pass_telescope','pass_orbit','pass_rocket','pass_eclipse','pass_satellite','pass_castle','pass_shield','pass_sword','pass_crown') and not exists (
   select from public.bp_events where person=new.profile_id and action='winter_'||new.badge
 ) then raise exception 'Badge locked'; end if;
 return new;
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
 select least(65, floor(sum(case when q->>'code'='collection' then 10 else 5 end *
   case when (q->>'claimed')::boolean then 1.0 else (q->>'progress')::numeric / (q->>'goal')::int end))) into steps
 from jsonb_array_elements(shop->'quests') q;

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
