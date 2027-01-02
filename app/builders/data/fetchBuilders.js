"use client";


import { getSupabaseClient } from "../../../lib/supabase/client";
import { rewriteStorageUrl } from "../../../lib/supabase/storageUrl";
import { isOnline } from "../../../lib/presence/api";
import { readHeaderBg } from "../../../lib/profile/headerBg.mjs";

export const PROFILE_SELECT =
  "id, username, display_name, avatar_url, bio, role, created_at, last_seen_at, onboarding_completed_at, " +
  "builder:builder_profiles!builder_profiles_id_fkey!inner(*), " +
  "portfolio:portfolio_images(id, url, position, alt), " +
  "works:works!works_builder_id_fkey(id, title, duration_days, position, created_at, " +
  "photos:portfolio_images!portfolio_images_work_id_fkey(url, position))";

const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0);

function mapPortfolio(rows, works) {
  const covers = (works || [])
    .filter((w) => (w.photos || []).length > 0)
    .sort(
      (a, b) =>
        byPosition(a, b) ||
        String(a.created_at).localeCompare(String(b.created_at))
    )
    .map((w) => {
      const images = w.photos.slice().sort(byPosition).map((photo) => rewriteStorageUrl(photo.url));
      return { id: w.id, title: w.title || "Build", durationDays: w.duration_days, thumbnail: images[0], images };
    });
  if (covers.length > 0) return covers;

  return (rows || [])
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((p) => {
      const url = rewriteStorageUrl(p.url);
      return {
        id: p.id,
        title: p.alt || "Build",
        thumbnail: url,
        images: [url],
      };
    });
}

function isHiddenFromFeed(builderProfile) {
  if (builderProfile?.is_hidden === true) return true;
  const status = builderProfile?.availability_status || "available";
  if (status === "busy") return true;
  if (builderProfile?.is_available === false) return true;
  return false;
}

const hasPortfolio = (row) => Array.isArray(row.portfolio) && row.portfolio.length > 0;

export function mapRow(row) {
  const bp = row.builder || {};
  const specialties = Array.isArray(bp.specialties) ? bp.specialties : [];
  const buildTypes = Array.isArray(bp.build_types) ? bp.build_types : [];
  const availability = bp.availability_status || "available";

  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name || row.username || "Builder",
    avatar: rewriteStorageUrl(row.avatar_url) || null,

    bio: row.bio || "",
    provider_type: "builder",
    availability_status: availability,
    is_available: bp.is_available !== false,
    online: isOnline(row.last_seen_at),
    member_since: row.created_at || null,
    building_since: bp.building_since ?? null,
    specialties,

    portfolio: mapPortfolio(row.portfolio, row.works),
    styles: specialties,
    build_types: buildTypes,
  };
}

export async function fetchBuilders() {
  const supabase = getSupabaseClient();
  if (!supabase) return { builders: [], error: null };

  const base = () =>
    supabase
      .from("profiles")
      .select(PROFILE_SELECT + ",reviews:builder_reviews!builder_reviews_builder_id_fkey(rating)")
      .is("reviews.hidden_at", null)
      .not("onboarding_completed_at", "is", null)
      .not("username", "is", null);

  let { data, error } = await base().eq("builder.is_hidden", false);
  if (error?.code === "42703") {
    ({ data, error } = await base());
  }

  const builders = error
    ? []
    : (data || [])
        .filter((row) => row.builder && !isHiddenFromFeed(row.builder) && hasPortfolio(row))
        .map(row => {
          const reviews = row.reviews || [];
          const count = reviews.length;
          const sum = reviews.reduce((total, review) => total + review.rating, 0);
          return {
            ...mapRow(row),
            reviewsCount: count,
            ratingAvg: count ? Math.round(sum * 10 / count) / 10 : null,
          };
        });

  return { builders, error: error || null };
}


function mapProfileRow(row) {
  const base = mapRow(row);
  const bp = row.builder || {};
  return {
    ...base,
    id: row.id,
    contact_links: bp.contact_links || null,
    member_since: base.member_since || new Date().toISOString(),
    last_seen_at: row.last_seen_at || null,
    building_since: bp.building_since ?? null,
    is_hidden: bp.is_hidden === true,
    headerBg: readHeaderBg(bp),
  };
}

const escapeLike = (value) => String(value).replace(/[\\%_]/g, "\\$&");

export async function fetchBuilderByUsername(username) {
  const supabase = getSupabaseClient();
  if (!supabase || !username) return { builder: null, error: null };

  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT)
    .ilike("username", escapeLike(username))
    .maybeSingle();

  if (error) return { builder: null, error };
  if (!data || !data.builder) return { builder: null, error: null };

  return { builder: mapProfileRow(data), error: null };
}

export async function fetchBuilderById(id) {
  const supabase = getSupabaseClient();
  if (!supabase || !id) return { builder: null, error: null };

  const { data, error } = await supabase.from("profiles").select(PROFILE_SELECT).eq("id", id).maybeSingle();

  if (error) return { builder: null, error };
  if (!data || !data.builder) return { builder: null, error: null };

  return { builder: mapProfileRow(data), error: null };
}
