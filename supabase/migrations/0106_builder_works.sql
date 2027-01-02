
create extension if not exists "pgcrypto";



create or replace function public.works_per_builder_max()
returns int language sql immutable set search_path = public as $$ select 300; $$;

create or replace function public.work_photos_max()
returns int language sql immutable set search_path = public as $$ select 10; $$;

create or replace function public.price_tiers_per_builder_max()
returns int language sql immutable set search_path = public as $$ select 12; $$;

create or replace function public.work_coauthors_max()
returns int language sql immutable set search_path = public as $$ select 8; $$;


create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public._is_builder(p_user uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.builder_profiles bp where bp.id = p_user);
$$;

revoke all on function public._is_builder(uuid) from public;


create table if not exists public.builder_price_tiers (
  id uuid primary key default gen_random_uuid(),
  builder_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  days_min smallint,
  days_max smallint,
  price_from_cents integer not null,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint builder_price_tiers_name_len
    check (char_length(btrim(name)) between 1 and 60),
  constraint builder_price_tiers_description_len
    check (description is null or char_length(description) <= 300),
  constraint builder_price_tiers_days check (
    (days_min is null or days_min between 1 and 365)
    and (days_max is null or days_max between 1 and 365)
    and (days_min is null or days_max is null or days_min <= days_max)
  ),
  constraint builder_price_tiers_price
    check (price_from_cents between 100 and 10000000)
);

create index if not exists builder_price_tiers_builder_idx
  on public.builder_price_tiers (builder_id, position);

drop trigger if exists builder_price_tiers_touch_updated_at on public.builder_price_tiers;
create trigger builder_price_tiers_touch_updated_at
  before update on public.builder_price_tiers
  for each row execute function public.touch_updated_at();

create or replace function public.enforce_price_tier_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.builder_price_tiers where builder_id = new.builder_id)
     >= public.price_tiers_per_builder_max() then
    raise exception 'You can have up to % price tiers.', public.price_tiers_per_builder_max()
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists builder_price_tiers_limit on public.builder_price_tiers;
create trigger builder_price_tiers_limit
  before insert on public.builder_price_tiers
  for each row execute function public.enforce_price_tier_limit();


create table if not exists public.works (
  id uuid primary key default gen_random_uuid(),
  builder_id uuid not null references public.profiles(id) on delete cascade,
  title text,
  description text,
  mc_version text,
  size_label text,
  duration_days smallint,
  price_tier_id uuid references public.builder_price_tiers(id) on delete set null,
  position int not null default 0,
  is_pinned boolean not null default false,
  likes_count int not null default 0,
  views_count int not null default 0,
  removed_at timestamptz,
  removed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint works_title_len
    check (title is null or char_length(btrim(title)) between 1 and 80),
  constraint works_description_len
    check (description is null or char_length(description) <= 2000),
  constraint works_mc_version_len
    check (mc_version is null or char_length(mc_version) <= 24),
  constraint works_size_label_len
    check (size_label is null or char_length(size_label) <= 24),
  constraint works_duration
    check (duration_days is null or duration_days between 1 and 365),
  constraint works_counts_nonneg
    check (likes_count >= 0 and views_count >= 0)
);

create index if not exists works_builder_idx
  on public.works (builder_id, position);

create unique index if not exists works_one_pinned_idx
  on public.works (builder_id)
  where is_pinned;

drop trigger if exists works_touch_updated_at on public.works;
create trigger works_touch_updated_at
  before update on public.works
  for each row execute function public.touch_updated_at();

create or replace function public.enforce_work_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT'
     and (select count(*) from public.works where builder_id = new.builder_id)
         >= public.works_per_builder_max() then
    raise exception 'You can have up to % works.', public.works_per_builder_max()
      using errcode = 'check_violation';
  end if;

  if new.price_tier_id is not null
     and not exists (
       select 1 from public.builder_price_tiers t
        where t.id = new.price_tier_id and t.builder_id = new.builder_id
     ) then
    raise exception 'That price tier belongs to another builder.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists works_rules on public.works;
create trigger works_rules
  before insert or update of price_tier_id on public.works
  for each row execute function public.enforce_work_rules();


create table if not exists public.work_coauthors (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.works(id) on delete cascade,
  coauthor_id uuid references public.profiles(id) on delete cascade,
  name text,
  role text,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  constraint work_coauthors_one_target
    check ((coauthor_id is null) <> (name is null)),
  constraint work_coauthors_name_len
    check (name is null or char_length(btrim(name)) between 1 and 40),
  constraint work_coauthors_role_len
    check (role is null or char_length(role) <= 40),
  constraint work_coauthors_unique_profile unique (work_id, coauthor_id)
);

create index if not exists work_coauthors_work_idx
  on public.work_coauthors (work_id, position);
create index if not exists work_coauthors_coauthor_idx
  on public.work_coauthors (coauthor_id)
  where coauthor_id is not null;

create or replace function public.enforce_work_coauthor_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
begin
  select builder_id into v_owner from public.works where id = new.work_id;

  if new.coauthor_id is not null
     and (tg_op = 'INSERT' or new.coauthor_id is distinct from old.coauthor_id) then
    if new.coauthor_id = v_owner then
      raise exception 'You cannot credit yourself as a co-author.'
        using errcode = 'check_violation';
    end if;
    if not public._is_builder(new.coauthor_id) or public.is_builder_hidden(new.coauthor_id) then
      raise exception 'That builder is not on BuildEx.'
        using errcode = 'check_violation';
    end if;
  end if;

  if tg_op = 'INSERT'
     and (select count(*) from public.work_coauthors where work_id = new.work_id)
         >= public.work_coauthors_max() then
    raise exception 'A work can credit up to % co-authors.', public.work_coauthors_max()
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists work_coauthors_rules on public.work_coauthors;
create trigger work_coauthors_rules
  before insert or update on public.work_coauthors
  for each row execute function public.enforce_work_coauthor_rules();


alter table public.portfolio_images
  add column if not exists work_id uuid references public.works(id) on delete cascade;

create index if not exists portfolio_images_work_idx
  on public.portfolio_images (work_id, position);

create or replace function public.enforce_work_photo_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.work_id is null then
    return new;
  end if;

  if not exists (
    select 1 from public.works w
     where w.id = new.work_id and w.builder_id = new.builder_id
  ) then
    raise exception 'That work belongs to another builder.'
      using errcode = 'check_violation';
  end if;

  if (tg_op = 'INSERT' or new.work_id is distinct from old.work_id)
     and (select count(*) from public.portfolio_images where work_id = new.work_id)
         >= public.work_photos_max() then
    raise exception 'A work can have up to % photos.', public.work_photos_max()
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists portfolio_images_work_rules on public.portfolio_images;
create trigger portfolio_images_work_rules
  before insert or update of work_id, builder_id on public.portfolio_images
  for each row execute function public.enforce_work_photo_rules();

create or replace function public.is_work_removed(p_work uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(
    (select w.removed_at is not null from public.works w where w.id = p_work),
    false
  );
$$;

revoke all on function public.is_work_removed(uuid) from public;
grant execute on function public.is_work_removed(uuid) to anon, authenticated;

drop policy if exists "portfolio images are viewable" on public.portfolio_images;
create policy "portfolio images are viewable"
  on public.portfolio_images for select
  using (
    builder_id = auth.uid()
    or (
      not public.is_builder_hidden(builder_id)
      and not public.is_work_removed(work_id)
    )
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
    )
  );


create or replace function public.portfolio_image_autowork()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_work uuid;
begin
  if new.work_id is null then
    insert into public.works (builder_id, position)
    values (new.builder_id, coalesce(new.position, 0))
    returning id into v_work;
    new.work_id := v_work;
  end if;
  return new;
end;
$$;

drop trigger if exists portfolio_images_autowork on public.portfolio_images;
create trigger portfolio_images_autowork
  before insert on public.portfolio_images
  for each row execute function public.portfolio_image_autowork();

create or replace function public.portfolio_image_sync_shell_position()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.works w
     set position = new.position
   where w.id = new.work_id
     and w.title is null
     and w.description is null
     and (select count(*) from public.portfolio_images p where p.work_id = w.id) = 1;
  return new;
end;
$$;

drop trigger if exists portfolio_images_sync_shell_position on public.portfolio_images;
create trigger portfolio_images_sync_shell_position
  after update of position on public.portfolio_images
  for each row
  when (new.work_id is not null)
  execute function public.portfolio_image_sync_shell_position();

create or replace function public.portfolio_image_drop_empty_shell()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.works w
   where w.id = old.work_id
     and w.title is null
     and w.description is null
     and not exists (select 1 from public.portfolio_images p where p.work_id = w.id);
  return old;
end;
$$;

drop trigger if exists portfolio_images_drop_empty_shell on public.portfolio_images;
create trigger portfolio_images_drop_empty_shell
  after delete on public.portfolio_images
  for each row
  when (old.work_id is not null)
  execute function public.portfolio_image_drop_empty_shell();

do $$
declare
  r record;
  v_work uuid;
begin
  for r in
    select id, builder_id, position, created_at
      from public.portfolio_images
     where work_id is null
     order by builder_id, position, created_at
  loop
    insert into public.works (builder_id, position, created_at, updated_at)
    values (r.builder_id, r.position, coalesce(r.created_at, now()), coalesce(r.created_at, now()))
    returning id into v_work;

    update public.portfolio_images set work_id = v_work where id = r.id;
  end loop;
end;
$$;


alter table public.works enable row level security;
alter table public.builder_price_tiers enable row level security;
alter table public.work_coauthors enable row level security;

revoke all on public.works from anon, authenticated;
revoke all on public.builder_price_tiers from anon, authenticated;
revoke all on public.work_coauthors from anon, authenticated;

grant select on public.works to anon, authenticated;
grant insert (
  builder_id, title, description, mc_version, size_label, duration_days,
  price_tier_id, position, is_pinned
) on public.works to authenticated;
grant update (
  title, description, mc_version, size_label, duration_days,
  price_tier_id, position, is_pinned
) on public.works to authenticated;
grant delete on public.works to authenticated;

grant select on public.builder_price_tiers to anon, authenticated;
grant insert (builder_id, name, description, days_min, days_max, price_from_cents, position)
  on public.builder_price_tiers to authenticated;
grant update (name, description, days_min, days_max, price_from_cents, position)
  on public.builder_price_tiers to authenticated;
grant delete on public.builder_price_tiers to authenticated;

grant select on public.work_coauthors to anon, authenticated;
grant insert (work_id, coauthor_id, name, role, position)
  on public.work_coauthors to authenticated;
grant update (coauthor_id, name, role, position)
  on public.work_coauthors to authenticated;
grant delete on public.work_coauthors to authenticated;

drop policy if exists "works are viewable" on public.works;
create policy "works are viewable"
  on public.works for select
  using (
    builder_id = auth.uid()
    or (removed_at is null and not public.is_builder_hidden(builder_id))
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
    )
  );

drop policy if exists "builders insert own works" on public.works;
create policy "builders insert own works"
  on public.works for insert
  with check (
    builder_id = auth.uid()
    and exists (select 1 from public.builder_profiles bp where bp.id = auth.uid())
  );

drop policy if exists "builders update own works" on public.works;
create policy "builders update own works"
  on public.works for update
  using (builder_id = auth.uid())
  with check (builder_id = auth.uid());

drop policy if exists "builders delete own works" on public.works;
create policy "builders delete own works"
  on public.works for delete
  using (builder_id = auth.uid());

drop policy if exists "price tiers are viewable" on public.builder_price_tiers;
create policy "price tiers are viewable"
  on public.builder_price_tiers for select
  using (
    builder_id = auth.uid()
    or not public.is_builder_hidden(builder_id)
    or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
    )
  );

drop policy if exists "builders insert own price tiers" on public.builder_price_tiers;
create policy "builders insert own price tiers"
  on public.builder_price_tiers for insert
  with check (
    builder_id = auth.uid()
    and exists (select 1 from public.builder_profiles bp where bp.id = auth.uid())
  );

drop policy if exists "builders update own price tiers" on public.builder_price_tiers;
create policy "builders update own price tiers"
  on public.builder_price_tiers for update
  using (builder_id = auth.uid())
  with check (builder_id = auth.uid());

drop policy if exists "builders delete own price tiers" on public.builder_price_tiers;
create policy "builders delete own price tiers"
  on public.builder_price_tiers for delete
  using (builder_id = auth.uid());

drop policy if exists "work coauthors are viewable" on public.work_coauthors;
create policy "work coauthors are viewable"
  on public.work_coauthors for select
  using (exists (select 1 from public.works w where w.id = work_id));

drop policy if exists "builders manage own work coauthors" on public.work_coauthors;
create policy "builders manage own work coauthors"
  on public.work_coauthors for all
  using (exists (select 1 from public.works w where w.id = work_id and w.builder_id = auth.uid()))
  with check (exists (select 1 from public.works w where w.id = work_id and w.builder_id = auth.uid()));

create or replace function public.remove_me_from_work(p_work uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from public.work_coauthors
   where work_id = p_work and coauthor_id = auth.uid();
end;
$$;

revoke all on function public.remove_me_from_work(uuid) from public;
grant execute on function public.remove_me_from_work(uuid) to authenticated;


alter table public.builder_profiles
  add column if not exists building_since smallint;

do $$
begin
  alter table public.builder_profiles
    add constraint builder_profiles_building_since_range
    check (building_since is null or building_since between 2009 and 2100);
exception when duplicate_object then null;
end;
$$;

grant insert (building_since) on public.builder_profiles to authenticated;
grant update (building_since) on public.builder_profiles to authenticated;


drop policy if exists "users delete own builder profile" on public.builder_profiles;
create policy "users delete own builder profile"
  on public.builder_profiles for delete
  using (auth.uid() = id and is_hidden = false);


do $$
begin
  update storage.buckets
     set file_size_limit = 8388608,
         allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
   where id = 'portfolios';
exception when insufficient_privilege then
  raise notice 'Could not update the portfolios bucket limits - set them in the dashboard.';
end;
$$;


notify pgrst, 'reload schema';
