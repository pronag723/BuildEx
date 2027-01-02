
do $$
declare
  fk record;
begin
  for fk in
    select distinct c.conname
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
     where c.conrelid = 'public.ready_build_purchases'::regclass
       and c.contype = 'f'
       and a.attname in ('buyer_id', 'builder_id', 'listing_id', 'version_id')
  loop
    execute format('alter table public.ready_build_purchases drop constraint %I', fk.conname);
  end loop;
end $$;

alter table public.ready_build_purchases
  alter column buyer_id drop not null,
  alter column listing_id drop not null,
  alter column version_id drop not null;

alter table public.ready_build_purchases
  add constraint ready_build_purchases_buyer_id_fkey
    foreign key (buyer_id) references public.profiles(id) on delete set null,
  add constraint ready_build_purchases_builder_id_fkey
    foreign key (builder_id) references public.profiles(id) on delete set null,
  add constraint ready_build_purchases_listing_id_fkey
    foreign key (listing_id) references public.ready_builds(id) on delete set null,
  add constraint ready_build_purchases_version_id_fkey
    foreign key (version_id) references public.ready_build_versions(id) on delete set null;

alter table public.ready_build_purchases drop constraint if exists ready_build_purchases_exactly_one_seller;
alter table public.ready_build_purchases drop constraint if exists ready_build_purchases_at_most_one_seller;
alter table public.ready_build_purchases add constraint ready_build_purchases_at_most_one_seller
  check (builder_id is null or studio_id is null);

notify pgrst, 'reload schema';
