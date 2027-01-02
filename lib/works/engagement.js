"use client";


import { getSupabaseClient } from "../supabase/client";

const VIEWED_KEY = "buildex:viewed-works";
const VIEWED_MAX = 500;

function readViewed() {
  try {
    const raw = window.sessionStorage.getItem(VIEWED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function rememberViewed(workId) {
  try {
    const list = readViewed().filter((id) => id !== workId);
    list.push(workId);
    window.sessionStorage.setItem(VIEWED_KEY, JSON.stringify(list.slice(-VIEWED_MAX)));
  } catch {
  }
}

export async function toggleWorkLike(workId) {
  const supabase = getSupabaseClient();
  if (!supabase || !workId) return { liked: null, likes: null, error: null };

  const { data, error } = await supabase.rpc("toggle_work_like", { p_work: workId });
  if (error) return { liked: null, likes: null, error };
  return { liked: !!data?.liked, likes: data?.likes_count ?? null, error: null };
}

export async function fetchMyLikes(userId, workIds) {
  const supabase = getSupabaseClient();
  const ids = (workIds || []).filter(Boolean);
  if (!supabase || !userId || ids.length === 0) return { likedIds: new Set(), error: null };

  const { data, error } = await supabase
    .from("work_likes")
    .select("work_id")
    .eq("user_id", userId)
    .in("work_id", ids);

  if (error) return { likedIds: new Set(), error };
  return { likedIds: new Set((data || []).map((row) => row.work_id)), error: null };
}

export function recordWorkView(workId) {
  const supabase = getSupabaseClient();
  if (!supabase || !workId) return;
  if (readViewed().includes(workId)) return;
  rememberViewed(workId);
  supabase
    .rpc("record_work_view", { p_work: workId })
    .then(() => {}, () => {});
}

export async function fetchBuilderStats(builderId) {
  const supabase = getSupabaseClient();
  if (!supabase || !builderId) return { stats: null, error: null };

  const { data, error } = await supabase.rpc("get_builder_public_stats", { p_builder: builderId });
  if (error) return { stats: null, error };
  if (!data) return { stats: null, error: null };
  return {
    stats: {
      worksCount: data.works_count ?? 0,
      likesTotal: Number(data.likes_total ?? 0),
      viewsTotal: Number(data.views_total ?? 0),
      reviewsCount: data.reviews_count ?? 0,
      ratingAvg: data.rating_avg ?? null,
      responseMinutes: data.response_median_minutes ?? null,
      responseSamples: data.response_samples ?? 0,
    },
    error: null,
  };
}
