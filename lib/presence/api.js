"use client";


import { getSupabaseClient } from "../supabase/client";

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

export function isOnline(lastSeenAt) {
  if (!lastSeenAt) return false;
  const t = new Date(lastSeenAt).getTime();
  if (!Number.isFinite(t)) return false;
  return Date.now() - t < ONLINE_WINDOW_MS;
}

export async function touchPresence(userId) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return { error: null };

  const { error } = await supabase
    .from("profiles")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", userId);

  return { error: error || null };
}
