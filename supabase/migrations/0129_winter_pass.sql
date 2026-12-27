begin;
alter table public.profile_colors drop constraint profile_colors_badge_check;
alter table public.profile_colors add constraint profile_colors_badge_check
 check (badge in ('gem','moon','flame','sparkles','snowflake','pine'));

create function public.check_winter_badge() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.badge in ('snowflake','pine') and not exists (
   select from public.bp_events where person=new.profile_id and action='winter_'||new.badge
 ) then raise exception 'Badge locked'; end if;
 return new;
end $$;
create trigger require_winter_badge before insert or update on public.profile_colors
 for each row execute function public.check_winter_badge();

create function public.bp_winter(p_action text default null) returns jsonb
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
 select least(6,sum(case q->>'code' when 'collection' then (q->>'progress')::int
 when 'review' then 2*(q->>'progress')::int else 0 end)) into steps
 from jsonb_array_elements(shop->'quests') q;

 for prize in select * from (values
 (1,'winter_start',50,null::text),(2,'winter_frost',0,'#4279BA'),
 (3,'winter_pine',0,null),(4,'winter_bonus',100,null),
 (5,'winter_aurora',0,'#386D67'),(6,'winter_snowflake',0,null)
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
