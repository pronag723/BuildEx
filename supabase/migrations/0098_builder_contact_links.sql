
alter table public.builder_profiles
  add column if not exists contact_links jsonb not null default '{}'::jsonb;

comment on column public.builder_profiles.contact_links is
  'Optional off-platform contact, at most one of {discord, telegram, other}. '
  'Values are a bare handle or a plain https:// URL - validated by '
  'builder_profiles_contact_links_valid and by lib/onboarding/contactLinks.js.';

alter table public.builder_profiles
  drop constraint if exists builder_profiles_contact_links_valid;

alter table public.builder_profiles
  add constraint builder_profiles_contact_links_valid check (
    jsonb_typeof(contact_links) = 'object'

    and contact_links - array['discord', 'telegram', 'other']::text[] = '{}'::jsonb

    and (
      not (contact_links ? 'discord')
      or (
        jsonb_typeof(contact_links -> 'discord') = 'string'
        and length(contact_links ->> 'discord') <= 200
        and (
          contact_links ->> 'discord' ~ '^[A-Za-z0-9._]{2,32}(#[0-9]{4})?$'
          or contact_links ->> 'discord' ~
             '^https://(discord\.gg|discord\.com/invite|discordapp\.com/invite)/[A-Za-z0-9-]{1,64}$'
        )
      )
    )

    and (
      not (contact_links ? 'telegram')
      or (
        jsonb_typeof(contact_links -> 'telegram') = 'string'
        and length(contact_links ->> 'telegram') <= 200
        and (
          contact_links ->> 'telegram' ~ '^@?[A-Za-z0-9_]{5,32}$'
          or contact_links ->> 'telegram' ~
             '^https://(t\.me|telegram\.me)/[A-Za-z0-9_]{5,32}$'
        )
      )
    )

    and (
      not (contact_links ? 'other')
      or (
        jsonb_typeof(contact_links -> 'other') = 'string'
        and length(contact_links ->> 'other') <= 200
        and contact_links ->> 'other' ~
            '^https://[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+(:[0-9]{1,5})?(/[^[:space:]<>"'']*)?$'
      )
    )
  );

grant insert (contact_links) on public.builder_profiles to authenticated;
grant update (contact_links) on public.builder_profiles to authenticated;


notify pgrst, 'reload schema';
