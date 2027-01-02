
alter table public.builder_profiles
  add column if not exists contact_links jsonb not null default '{}'::jsonb;

comment on column public.builder_profiles.contact_links is
  'Public off-platform links, at most one per platform, keys limited to '
  '{discord, telegram, youtube, twitch, tiktok, instagram, x, other}. Values '
  'are a bare handle or a plain https:// URL on that platform''s own host - '
  'validated by builder_profiles_contact_links_valid and by '
  'lib/onboarding/contactLinks.js.';

alter table public.builder_profiles
  drop constraint if exists builder_profiles_contact_links_valid;

alter table public.builder_profiles
  add constraint builder_profiles_contact_links_valid check (
    jsonb_typeof(contact_links) = 'object'

    and contact_links - array[
      'discord', 'telegram', 'youtube', 'twitch', 'tiktok', 'instagram', 'x', 'other']::text[] = '{}'::jsonb

    and (
      not (contact_links ? 'discord')
      or (
        jsonb_typeof(contact_links -> 'discord') = 'string'
        and length(contact_links ->> 'discord') <= 200
        and (
          contact_links ->> 'discord' ~
             '^[A-Za-z0-9._]{2,32}(#[0-9]{4})?$'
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
          contact_links ->> 'telegram' ~
             '^@[A-Za-z0-9_]{5,32}$'
          or contact_links ->> 'telegram' ~
             '^https://(t\.me|telegram\.me)/[A-Za-z0-9_]{5,32}$'
        )
      )
    )

    and (
      not (contact_links ? 'youtube')
      or (
        jsonb_typeof(contact_links -> 'youtube') = 'string'
        and length(contact_links ->> 'youtube') <= 200
        and (
          contact_links ->> 'youtube' ~
             '^@[A-Za-z0-9._-]{3,30}$'
          or contact_links ->> 'youtube' ~
             '^https://((www\.|m\.)?youtube\.com|youtu\.be)/[A-Za-z0-9@._/-]{1,80}$'
        )
      )
    )

    and (
      not (contact_links ? 'twitch')
      or (
        jsonb_typeof(contact_links -> 'twitch') = 'string'
        and length(contact_links ->> 'twitch') <= 200
        and (
          contact_links ->> 'twitch' ~
             '^[A-Za-z0-9_]{4,25}$'
          or contact_links ->> 'twitch' ~
             '^https://(www\.)?twitch\.tv/[A-Za-z0-9_]{4,25}$'
        )
      )
    )

    and (
      not (contact_links ? 'tiktok')
      or (
        jsonb_typeof(contact_links -> 'tiktok') = 'string'
        and length(contact_links ->> 'tiktok') <= 200
        and (
          contact_links ->> 'tiktok' ~
             '^@[A-Za-z0-9._]{2,24}$'
          or contact_links ->> 'tiktok' ~
             '^https://(www\.)?tiktok\.com/@[A-Za-z0-9._]{2,24}$'
        )
      )
    )

    and (
      not (contact_links ? 'instagram')
      or (
        jsonb_typeof(contact_links -> 'instagram') = 'string'
        and length(contact_links ->> 'instagram') <= 200
        and (
          contact_links ->> 'instagram' ~
             '^@[A-Za-z0-9._]{1,30}$'
          or contact_links ->> 'instagram' ~
             '^https://(www\.)?instagram\.com/[A-Za-z0-9._]{1,30}/?$'
        )
      )
    )

    and (
      not (contact_links ? 'x')
      or (
        jsonb_typeof(contact_links -> 'x') = 'string'
        and length(contact_links ->> 'x') <= 200
        and (
          contact_links ->> 'x' ~
             '^@[A-Za-z0-9_]{1,15}$'
          or contact_links ->> 'x' ~
             '^https://(www\.)?(x\.com|twitter\.com)/[A-Za-z0-9_]{1,15}$'
        )
      )
    )

    and (
      not (contact_links ? 'other')
      or (
        jsonb_typeof(contact_links -> 'other') = 'string'
        and length(contact_links ->> 'other') <= 200
        and (
          contact_links ->> 'other' ~
             '^https://[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+(:[0-9]{1,5})?(/[^[:space:]<>"'']*)?$'
        )
      )
    )
  );

grant insert (contact_links) on public.builder_profiles to authenticated;
grant update (contact_links) on public.builder_profiles to authenticated;

notify pgrst, 'reload schema';
