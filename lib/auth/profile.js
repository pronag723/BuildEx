import { rewriteStorageUrl } from "../supabase/storageUrl";

function rewriteProfileUrls(row) {
  if (!row) return row;
  return {
    ...row,
    avatar_url: rewriteStorageUrl(row.avatar_url),
    banner_url: rewriteStorageUrl(row.banner_url),
  };
}

function pickMetadata(user) {
  const meta = user?.user_metadata || {};
  const identityMeta = user?.identities?.[0]?.identity_data || {};
  const merged = { ...identityMeta, ...meta };

  const provider = user?.app_metadata?.provider || user?.identities?.[0]?.provider || null;

  const avatarUrl =
    merged.avatar_url ||
    merged.picture ||
    merged.image_url ||
    null;

  const emailOnly = provider === "email";
  const emailLocalPart = !emailOnly && user?.email ? user.email.split("@")[0] : null;
  const neutralHandle = `user_${String(user?.id || "").replace(/-/g, "").slice(0, 6) || "new"}`;

  const displayName =
    merged.full_name ||
    merged.name ||
    merged.global_name ||
    merged.user_name ||
    merged.preferred_username ||
    emailLocalPart ||
    (emailOnly ? neutralHandle : "Builder");

  const baseUsername =
    merged.user_name ||
    merged.preferred_username ||
    merged.username ||
    emailLocalPart ||
    (emailOnly ? neutralHandle : null) ||
    user?.id?.slice(0, 8) ||
    "user";

  const username = String(baseUsername)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "")
    .slice(0, 24) || `user_${user?.id?.slice(0, 6) || "new"}`;

  const discordId = provider === "discord" ? merged.provider_id || merged.sub || null : null;

  return { provider, avatarUrl, displayName, username, discordId };
}

function describeError(err) {
  if (!err) return null;
  const out = {
    code: err.code || err.name || null,
    message: err.message || null,
    details: err.details ?? null,
    hint: err.hint ?? null,
    status: err.status ?? null,
  };
  if (!out.message) {
    try {
      out.message = JSON.stringify(err) || String(err);
    } catch {
      out.message = String(err);
    }
  }
  return out;
}

function isUniqueViolation(err) {
  if (!err) return false;
  if (err.code === "23505") return true;
  return /duplicate key|unique constraint|already exists/i.test(err.message || "");
}

export async function ensureProfile(supabase, user) {
  if (!supabase || !user) return { profile: null, created: false, skipped: true };

  const PROFILE_COLUMNS =
    "id, username, display_name, avatar_url, banner_url, bio, role, interests, preferred_server_type, minecraft_username, onboarding_completed_at, is_admin";

  try {
    // eslint-disable-next-line no-console
    console.debug("[ensureProfile] looking up profile for", user.id);
    const { data: existing, error: fetchError } = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();

    if (fetchError && fetchError.code !== "PGRST116") {
      // eslint-disable-next-line no-console
      console.error("[ensureProfile] SELECT failed:", describeError(fetchError));
      return { profile: null, created: false, error: fetchError, skipped: false };
    }

    if (existing) {
      // eslint-disable-next-line no-console
      console.debug("[ensureProfile] existing row found");
      return { profile: rewriteProfileUrls(existing), created: false, skipped: false };
    }

    const meta = pickMetadata(user);
    const baseRow = {
      id: user.id,
      username: meta.username,
      display_name: meta.displayName,
      avatar_url: null,
      discord_id: meta.discordId,
      role: null
    };

    async function insertRow(row) {
      return supabase
        .from("profiles")
        .upsert(row, { onConflict: "id", ignoreDuplicates: true })
        .select(PROFILE_COLUMNS);
    }

    // eslint-disable-next-line no-console
    console.debug("[ensureProfile] inserting new row:", baseRow);
    let { data: insertedRows, error: insertError } = await insertRow(baseRow);

    if (insertError && isUniqueViolation(insertError)) {
      const suffix = String(user.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 6) || "new";
      const uniqueRow = {
        ...baseRow,
        username: `${String(baseRow.username || "user").slice(0, 17)}_${suffix}`.toLowerCase(),
        discord_id: null
      };
      // eslint-disable-next-line no-console
      console.warn("[ensureProfile] a unique column was taken; retrying with handle", uniqueRow.username);
      ({ data: insertedRows, error: insertError } = await insertRow(uniqueRow));
    }

    if (insertError) {
      // eslint-disable-next-line no-console
      console.error("[ensureProfile] INSERT failed:", describeError(insertError));
      const { data: refetched } = await supabase
        .from("profiles")
        .select(PROFILE_COLUMNS)
        .eq("id", user.id)
        .maybeSingle();

      if (refetched) {
        return { profile: rewriteProfileUrls(refetched), created: false, skipped: false };
      }

      return { profile: null, created: false, error: insertError, skipped: false };
    }

    const inserted = Array.isArray(insertedRows) ? insertedRows[0] : insertedRows;
    if (inserted) {
      // eslint-disable-next-line no-console
      console.debug("[ensureProfile] inserted ok");
      return { profile: rewriteProfileUrls(inserted), created: true, skipped: false };
    }

    // eslint-disable-next-line no-console
    console.debug("[ensureProfile] row already existed; refetching");
    const { data: refetched } = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", user.id)
      .maybeSingle();
    return { profile: rewriteProfileUrls(refetched) || null, created: false, skipped: false };
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("[ensureProfile] threw:", describeError(error));
    return { profile: null, created: false, error, skipped: false };
  }
}

export function displayInfoFromUser(user, profile) {
  if (!user) return null;
  const meta = pickMetadata(user);
  const chosenAvatar = String(profile?.avatar_url || "").trim();
  return {
    id: user.id,
    email: user.email || null,
    displayName: profile?.display_name || meta.displayName,
    username: profile?.username || meta.username,
    avatarUrl: chosenAvatar || null,
    role: profile?.role || null,
    provider: meta.provider
  };
}
