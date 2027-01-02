"use client";


const LEGACY_HOSTS = ["czorlwcjseiwpjuwtpry.supabase.co"];

function currentBase() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

export function rewriteStorageUrl(url) {
  if (!url || typeof url !== "string") return url;
  const base = currentBase();
  if (!base) return url;
  if (url.startsWith(`${base}/`)) return url;
  for (const host of LEGACY_HOSTS) {
    if (url.includes(`://${host}/`)) {
      return url.replace(/^https?:\/\/[^/]+/, base);
    }
  }
  return url;
}

const URL_FIELD_KEYS = new Set([
  "avatar_url",
  "banner_url",
  "other_avatar_url",
  "reporter_avatar_url",
  "sender_avatar_url",
  "author_avatar_url",
  "builder_avatar_url",
  "thumbnail",
  "preview_url",
  "url",
]);

export function rewriteUrlsDeep(value) {
  if (value == null) return value;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(rewriteUrlsDeep);
  const out = {};
  for (const k of Object.keys(value)) {
    const v = value[k];
    if (typeof v === "string" && URL_FIELD_KEYS.has(k)) {
      out[k] = rewriteStorageUrl(v);
    } else if (v && typeof v === "object") {
      out[k] = rewriteUrlsDeep(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}
