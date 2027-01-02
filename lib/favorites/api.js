"use client";


import { getSupabaseClient } from "../supabase/client";

export async function listFavorites() {
  const supabase = getSupabaseClient();
  if (!supabase) return { builderIds: [], favoriteKeys: [], error: null };

  const { data, error } = await supabase
    .from("favorites")
    .select("builder_id, studio_id, ready_build_id")
    .order("created_at", { ascending: false });

  if (error) return { builderIds: [], favoriteKeys: [], error };
  const favoriteKeys = (data || []).map((row) => {
    if (row.ready_build_id) return `ready_build:${row.ready_build_id}`;
    if (row.studio_id) return `studio:${row.studio_id}`;
    return `builder:${row.builder_id}`;
  });
  return {
    builderIds: (data || []).map((row) => row.builder_id).filter(Boolean),
    favoriteKeys,
    error: null,
  };
}

export async function addFavorite(userId, targetId, providerType = "builder") {
  const supabase = getSupabaseClient();
  if (!supabase || !userId || !targetId) return { error: null };

  const { error } = await supabase
    .from("favorites")
    .insert({
      user_id: userId,
      builder_id: providerType === "builder" ? targetId : null,
      studio_id: providerType === "studio" ? targetId : null,
      ready_build_id: providerType === "ready_build" ? targetId : null,
    });

  if (error && error.code !== "23505") return { error };
  return { error: null };
}

export async function removeFavorite(userId, targetId, providerType = "builder") {
  const supabase = getSupabaseClient();
  if (!supabase || !userId || !targetId) return { error: null };

  let query = supabase
    .from("favorites")
    .delete()
    .eq("user_id", userId);
  query =
    providerType === "studio"
      ? query.eq("studio_id", targetId)
      : providerType === "ready_build"
        ? query.eq("ready_build_id", targetId)
        : query.eq("builder_id", targetId);
  const { error } = await query;

  return { error: error || null };
}
