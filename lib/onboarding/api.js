
import { BUCKETS, HANDLE_REGEX } from "./constants";
import { buildContactLinks } from "./contactLinks";
import { compressImage, IMAGE_PRESETS } from "../images/compress";
import { rewriteUrlsDeep } from "../supabase/storageUrl";
import { translate } from "../i18n/translate.mjs";
import { headerBgRow } from "../profile/headerBg.mjs";

const QUERY_TIMEOUT_MS = 12000;

function normalizeError(err, label) {
  if (!err) return null;
  if (typeof err === "object" && (err.code || err.message || err.details)) {
    return {
      code: err.code || null,
      message: err.message || String(err) || "Unknown error",
      details: err.details ?? null,
      hint: err.hint ?? null,
      status: err.status ?? null,
      name: err.name || null,
    };
  }
  if (err instanceof Error) {
    return {
      code: err.name || "ERROR",
      message: err.message || `Network error while running ${label}`,
      name: err.name || null,
      stack: err.stack || null,
    };
  }
  return {
    code: "UNKNOWN",
    message: typeof err === "string" ? err : `Unknown failure in ${label}`,
    raw: (() => {
      try {
        return JSON.stringify(err);
      } catch {
        return String(err);
      }
    })(),
  };
}

function withTimeout(promise, label) {
  return new Promise((resolve) => {
    let settled = false;
    const t = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({
        data: null,
        count: null,
        error: {
          code: "TIMEOUT",
          message: `${label} timed out after ${QUERY_TIMEOUT_MS}ms - Supabase REST endpoint is unreachable or extremely slow.`,
        },
      });
    }, QUERY_TIMEOUT_MS);
    promise.then((r) => {
      if (settled) return;
      settled = true;
      clearTimeout(t);
      if (r && r.error) resolve({ ...r, error: normalizeError(r.error, label) });
      else resolve(r);
    }, (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(t);
      resolve({ data: null, count: null, error: normalizeError(err, label) });
    });
  });
}

export async function fetchOnboardingState(supabase, userId, { prefetchedProfile = null } = {}) {
  if (!supabase || !userId) {
    return { profile: null, builderProfile: null, portfolioCount: 0, error: null };
  }

  const profilePromise = prefetchedProfile
    ? Promise.resolve({ data: prefetchedProfile, error: null })
    : withTimeout(
        supabase
          .from("profiles")
          .select(
            "id, username, display_name, avatar_url, banner_url, bio, role, interests, preferred_server_type, minecraft_username, onboarding_completed_at"
          )
          .eq("id", userId)
          .maybeSingle(),
        "profiles SELECT"
      );

  const [profileRes, builderRes, portfolioRes] = await Promise.all([
    profilePromise,
    withTimeout(
      supabase
        .from("builder_profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle(),
      "builder_profiles SELECT"
    ),
    withTimeout(
      supabase
        .from("portfolio_images")
        .select("id", { count: "exact", head: true })
        .eq("builder_id", userId),
      "portfolio_images COUNT"
    ),
  ]);

  if (profileRes.error) {
    return {
      profile: null,
      builderProfile: null,
      portfolioCount: 0,
      error: profileRes.error,
    };
  }

  return {
    profile: rewriteUrlsDeep(profileRes.data) || null,
    builderProfile: builderRes.data || null,
    portfolioCount: portfolioRes.count || 0,
    error: null,
  };
}

export async function markRoleAsBuilder(supabase, userId, currentRole) {
  const next =
    currentRole === "client" ? "both" : currentRole ? null : "builder";
  if (!next) return { error: null };
  const { error } = await supabase
    .from("profiles")
    .update({ role: next })
    .eq("id", userId);
  return { error };
}

export async function isHandleAvailable(supabase, handle, currentUserId) {
  const value = String(handle || "").toLowerCase();
  if (!HANDLE_REGEX.test(value)) {
    return { available: false, reason: "format" };
  }
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", value)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    return { available: false, reason: "error", error };
  }
  if (!data) return { available: true };
  if (currentUserId && data.id === currentUserId) return { available: true, ownedBySelf: true };
  return { available: false, reason: "taken" };
}

export async function upsertBuilderProfile(supabase, userId, patch) {
  const row = { id: userId, ...patch };
  const { error } = await supabase
    .from("builder_profiles")
    .upsert(row, { onConflict: "id" });
  return { error };
}

export async function saveBuilderIdentity(supabase, userId, payload) {
  const profileUpdate = {};

  if (payload.avatarUrl !== undefined) profileUpdate.avatar_url = payload.avatarUrl ?? null;
  if (payload.bio !== undefined) profileUpdate.bio = payload.bio ?? null;

  if (payload.displayName != null) {
    const cleanDisplayName = String(payload.displayName).trim();
    if (cleanDisplayName.length < 2) {
      return { error: { message: translate("onboarding.apiErrors.nameTooShort") } };
    }
    profileUpdate.display_name = cleanDisplayName;
  }

  if (payload.handle != null) {
    const cleanHandle = String(payload.handle).toLowerCase();
    if (!HANDLE_REGEX.test(cleanHandle)) {
      return { error: { message: translate("onboarding.apiErrors.handleInvalid") } };
    }
    profileUpdate.username = cleanHandle;
  }

  if (Object.keys(profileUpdate).length > 0) {
    const { error: profileErr } = await supabase
      .from("profiles")
      .update(profileUpdate)
      .eq("id", userId);
    if (profileErr) return { error: profileErr };
  }

  const builderPatch = {};
  if (payload.contactLinks !== undefined) {
    const rows = Array.isArray(payload.contactLinks) ? payload.contactLinks : [];
    const links = buildContactLinks(rows);
    const filledRows = rows.filter((r) => String(r?.value || "").trim()).length;
    if (filledRows > 0 && Object.keys(links).length < filledRows) {
      return { error: { message: translate("onboarding.apiErrors.linkInvalid") } };
    }
    builderPatch.contact_links = links;
  }
  if (payload.buildingSince !== undefined) {
    builderPatch.building_since = payload.buildingSince ?? null;
  }

  if (!payload.ensureBuilderRow && Object.keys(builderPatch).length === 0) {
    return { error: null };
  }
  const { error: builderErr } = await upsertBuilderProfile(supabase, userId, builderPatch);
  return { error: builderErr };
}

export async function saveHeaderBackground(supabase, userId, bg) {
  if (!supabase || !userId) return { error: { message: "Supabase not configured" } };
  return upsertBuilderProfile(supabase, userId, headerBgRow(bg));
}

export async function markOnboardingComplete(supabase, userId) {
  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq("id", userId);
  return { error };
}

export async function cancelOnboarding(supabase, userId, currentRole = null) {
  if (!supabase || !userId) return { error: { message: translate("onboarding.apiErrors.notSignedIn") } };

  await supabase.from("works").delete().eq("builder_id", userId);
  await supabase.from("portfolio_images").delete().eq("builder_id", userId);
  await supabase.from("builder_profiles").delete().eq("id", userId);

  const nextRole =
    currentRole === "builder" ? null : currentRole === "both" ? "client" : undefined;
  if (nextRole !== undefined) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: nextRole })
      .eq("id", userId);
    return { error };
  }

  return { error: null };
}

export async function deleteOwnAccount(supabase) {
  if (!supabase) return { error: { message: translate("onboarding.apiErrors.notConnected") } };
  const { data, error } = await supabase.functions.invoke("delete-account", {
    method: "POST",
  });
  if (error) {
    const normalized = normalizeError(error, "delete-account Edge Function");
    let serverMessage = null;
    try {
      const response = error?.context?.clone?.() || error?.context;
      const body = await response?.json?.();
      serverMessage = typeof body?.error === "string" ? body.error : null;
    } catch {
    }
    return {
      error: {
        ...normalized,
        status: error?.context?.status ?? normalized?.status ?? null,
        message: serverMessage || normalized?.message || translate("onboarding.apiErrors.deleteFailed"),
      },
    };
  }
  if (!data?.deleted) {
    return { error: { message: data?.error || translate("onboarding.apiErrors.deleteFailed") } };
  }
  return { error: null };
}

function safeExtension(file) {
  const fromName = (file?.name || "").split(".").pop()?.toLowerCase() || "";
  if (/^[a-z0-9]{1,5}$/.test(fromName)) return fromName;
  const fromType = (file?.type || "").split("/").pop()?.toLowerCase() || "";
  if (fromType === "jpeg") return "jpg";
  if (/^[a-z0-9]{1,5}$/.test(fromType)) return fromType;
  return "png";
}

function randomSegment() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 14);
}

export async function uploadImage(supabase, { bucket, userId, file, onProgress, preset }) {
  if (!supabase || !userId || !file) {
    return { url: null, error: { message: translate("onboarding.apiErrors.uploadArgs") } };
  }

  const uploadFile = await compressImage(file, preset);

  const path = `${userId}/${randomSegment()}-${Date.now()}.${safeExtension(uploadFile)}`;

  onProgress?.(0.1);

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, uploadFile, {
      cacheControl: "2592000",
      upsert: false,
      contentType: uploadFile.type || undefined,
    });

  if (uploadError) {
    onProgress?.(0);
    return { url: null, path: null, error: uploadError };
  }

  onProgress?.(0.95);
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  onProgress?.(1);
  return { url: data?.publicUrl || null, path, error: null };
}

export function uploadAvatar(supabase, userId, file, onProgress) {
  return uploadImage(supabase, { bucket: BUCKETS.avatars, userId, file, onProgress, preset: IMAGE_PRESETS.avatar });
}

export function uploadHeaderImage(supabase, userId, file, onProgress) {
  return uploadImage(supabase, { bucket: BUCKETS.portfolios, userId, file, onProgress, preset: IMAGE_PRESETS.banner });
}

export function uploadPortfolioImage(supabase, userId, file, onProgress) {
  return uploadImage(supabase, { bucket: BUCKETS.portfolios, userId, file, onProgress, preset: IMAGE_PRESETS.portfolio });
}

export async function listPortfolioImages(supabase, userId) {
  const { data, error } = await supabase
    .from("portfolio_images")
    .select("id, url, storage_path, position, alt")
    .eq("builder_id", userId)
    .order("position", { ascending: true });
  return { images: rewriteUrlsDeep(data || []), error };
}

export async function insertPortfolioImage(supabase, userId, { url, storagePath, position, alt }) {
  const { data, error } = await supabase
    .from("portfolio_images")
    .insert({
      builder_id: userId,
      url,
      storage_path: storagePath || null,
      position: position ?? 0,
      alt: alt || null,
    })
    .select("id, url, storage_path, position, alt")
    .single();
  return { image: data || null, error };
}

export async function updatePortfolioPositions(supabase, userId, images) {
  const updates = await Promise.all(
    images.map((img) =>
      supabase
        .from("portfolio_images")
        .update({ position: img.position })
        .eq("id", img.id)
        .eq("builder_id", userId)
    )
  );
  const failure = updates.find((u) => u.error);
  return { error: failure?.error || null };
}

export async function deletePortfolioImage(supabase, userId, id) {
  const { data: row } = await supabase
    .from("portfolio_images")
    .select("storage_path")
    .eq("id", id)
    .eq("builder_id", userId)
    .maybeSingle();

  if (row?.storage_path) {
    await supabase.storage.from(BUCKETS.portfolios).remove([row.storage_path]);
  }

  const { error } = await supabase
    .from("portfolio_images")
    .delete()
    .eq("id", id)
    .eq("builder_id", userId);
  return { error };
}
