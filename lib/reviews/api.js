"use client";


import { ensureProfile } from "../auth/profile";
import { getSupabaseClient } from "../supabase/client";
import { rewriteStorageUrl } from "../supabase/storageUrl";

export const REVIEWS_PAGE_SIZE = 10;

const REVIEW_SELECT =
  "id, builder_id, reviewer_id, price_tier_id, rating, body, created_at, updated_at, hidden_at, " +
  "reviewer:profiles!builder_reviews_reviewer_id_fkey(id, username, display_name, avatar_url), " +
  "tier:builder_price_tiers!builder_reviews_price_tier_id_fkey(id, name)";

export function mapReview(row) {
  if (!row) return null;
  return {
    id: row.id,
    builderId: row.builder_id,
    reviewerId: row.reviewer_id,
    rating: row.rating,
    body: row.body,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    hidden: !!row.hidden_at,
    tier: row.tier ? { id: row.tier.id, name: row.tier.name } : null,
    reviewer: row.reviewer
      ? {
          id: row.reviewer.id,
          username: row.reviewer.username,
          displayName: row.reviewer.display_name || row.reviewer.username,
          avatarUrl: rewriteStorageUrl(row.reviewer.avatar_url) || null,
        }
      : null,
  };
}

export async function fetchReviews(builderId, { from = 0, to = REVIEWS_PAGE_SIZE - 1 } = {}) {
  const supabase = getSupabaseClient();
  if (!supabase || !builderId) return { reviews: [], count: 0, error: null };

  const { data, count, error } = await supabase
    .from("builder_reviews")
    .select(REVIEW_SELECT, { count: "exact" })
    .eq("builder_id", builderId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) return { reviews: [], count: 0, error };
  return { reviews: (data || []).map(mapReview), count: count ?? 0, error: null };
}

export async function fetchMyReview(builderId, userId) {
  const client = getSupabaseClient();
  if (!client || !builderId || !userId) return { review: null, error: new Error("Missing session") };
  const { data, error } = await client
    .from("builder_reviews")
    .select("id,rating,body,price_tier_id,created_at,updated_at,hidden_at")
    .eq("builder_id", builderId)
    .eq("reviewer_id", userId)
    .maybeSingle();
  return {
    review: data ? { ...mapReview(data), tierId: data.price_tier_id } : null,
    error,
  };
}

export async function upsertReview(builderId, { rating, body, tierId = null }, userId) {
  const supabase = getSupabaseClient();
  if (!supabase || !builderId) return { id: null, error: new Error("Supabase not configured") };

  const args = {
    p_builder: builderId,
    p_rating: rating,
    p_body: body,
    p_tier: tierId || null,
  };
  let { data, error } = await supabase.rpc("upsert_builder_review", args);

  if (userId && error?.code === "23503" && error.message?.includes("builder_reviews_reviewer_id_fkey")) {
    const { data: auth } = await supabase.auth.getUser();
    if (auth?.user?.id === userId) {
      const { profile } = await ensureProfile(supabase, auth.user);
      if (profile) ({ data, error } = await supabase.rpc("upsert_builder_review", args));
    }
  }
  if (error) return { id: null, error };
  return { id: data || null, error: null };
}

export async function deleteMyReview(builderId) {
  const supabase = getSupabaseClient();
  if (!supabase || !builderId) return { error: new Error("Supabase not configured") };

  const { error } = await supabase.rpc("delete_my_review", { p_builder: builderId });
  return { error: error || null };
}

export async function reportReview(reviewId, reason) {
  const supabase = getSupabaseClient();
  if (!supabase || !reviewId) return { id: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("report_review", {
    p_review: reviewId,
    p_reason: reason,
  });
  if (error) return { id: null, error };
  return { id: data || null, error: null };
}

export async function fetchAppealStatuses(builderId, ids) {
  const client = getSupabaseClient();
  if (!client || !ids.length) return {};
  const { data } = await client.from("review_reports")
    .select("review_id,status")
    .eq("reporter_id", builderId)
    .in("review_id", ids)
    .order("created_at", { ascending: false });
  const result = {};
  for (const row of data || []) result[row.review_id] ??= row.status;
  return result;
}
