create table public.academy_skills (
  builder_id uuid primary key references public.builder_profiles(id) on delete cascade,
  assessor uuid not null default auth.uid(),
  marks smallint[] not null check (
    array_ndims(marks)=1 and cardinality(marks)=6 and array_position(marks,null) is null
    and 0 <= all(marks) and 100 >= all(marks)
  ),
  check (builder_id <> assessor)
);
alter table public.academy_skills enable row level security;
revoke all on public.academy_skills from public, anon, authenticated;
grant select,insert,update on public.academy_skills to authenticated;
create policy read_skills on public.academy_skills for select to authenticated using (
  auth.uid()=builder_id or exists(select from public.profiles where id=auth.uid() and is_admin)
);
create policy assess_skills on public.academy_skills for all to authenticated
using (builder_id <> auth.uid() and exists(select from public.profiles where id=auth.uid() and is_admin))
with check (assessor=auth.uid() and builder_id <> auth.uid() and exists(select from public.profiles where id=auth.uid() and is_admin));
