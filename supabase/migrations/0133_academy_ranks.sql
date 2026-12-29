create or replace function public.bp_catalog() returns table(person uuid,rank_name text,perks text[])
language sql stable security definer set search_path='' as $$
 with works as (
  select w.builder_id,count(*) n from public.works w where w.removed_at is null
  and exists(select from public.portfolio_images i where i.work_id=w.id) group by 1
 ), reviews as (
  select builder_id,avg(rating) score from public.builder_reviews where hidden_at is null group by 1
 )
 select b.id,case when w.n>=15 and r.score>=4.8 then 'Master'
 when w.n>=8 and r.score>=4.3 then 'Expert'
 when w.n>=3 and r.score>=4 then 'Advanced' else 'Novice' end,
 array(select e.action from public.bp_events e where e.person=b.id and e.expires>now())
 from public.builder_profiles b left join works w on w.builder_id=b.id left join reviews r on r.builder_id=b.id
 where b.is_hidden is not true
$$;
