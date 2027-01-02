"use client";


import { getSupabaseClient } from "../supabase/client";

const NOTIFICATION_TYPE = "message";

export async function listNotifications(limit = 30) {
  const supabase = getSupabaseClient();
  if (!supabase) return { notifications: [], error: null };

  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, link, read_at, created_at")
    .eq("type", NOTIFICATION_TYPE)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) return { notifications: [], error };
  return { notifications: data || [], error: null };
}

export async function markNotificationRead(id) {
  const supabase = getSupabaseClient();
  if (!supabase || !id) return { error: null };

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);

  return { error: error || null };
}

export async function markAllNotificationsRead() {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: null };

  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("type", NOTIFICATION_TYPE)
    .is("read_at", null);

  return { error: error || null };
}

export async function clearNotifications() {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: null };

  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("type", NOTIFICATION_TYPE);

  return { error: error || null };
}

export function subscribeToNotifications(onChange) {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`notifications:${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "notifications" },
      (payload) => {
        if (payload.new?.type !== NOTIFICATION_TYPE) return;
        onChange?.(payload.new);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
