"use client";


import { getSupabaseClient } from "../supabase/client";
import { rewriteUrlsDeep } from "../supabase/storageUrl";
import { uploadImage } from "../onboarding/api";
import { BUCKETS } from "../onboarding/constants";
import { IMAGE_PRESETS } from "../images/compress";

export async function resolveProfileByUsername(username) {
  const supabase = getSupabaseClient();
  if (!supabase || !username) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .ilike("username", String(username).replace(/[\\%_]/g, "\\$&"))
    .maybeSingle();

  if (error || !data) return null;
  return rewriteUrlsDeep(data);
}

export async function getOrCreateConversation(otherId) {
  const supabase = getSupabaseClient();
  if (!supabase) return { conversationId: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("get_or_create_conversation", {
    other: otherId,
  });
  if (error) return { conversationId: null, error };
  return { conversationId: data, error: null };
}

function isRenderableConversation(c) {
  if (!c || !c.conversation_id) return false;
  if (c.conversation_type === "support") return true;
  if (c.conversation_type && c.conversation_type !== "direct") return false;
  return Boolean(c.other_id);
}

export const isSupportConversation = (c) => c?.conversation_type === "support";

export function chatImageUrl(meta) {
  if (!meta) return null;
  const path = typeof meta.path === "string" ? meta.path : "";
  if (path && /^[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/i.test(path)) {
    const supabase = getSupabaseClient();
    const url = supabase?.storage.from(BUCKETS.chatMedia).getPublicUrl(path)?.data?.publicUrl;
    if (url) return url;
  }
  return typeof meta.url === "string" ? meta.url : null;
}

export function isMissingFunction(error) {
  return error?.code === "PGRST202" || error?.code === "42883";
}

export async function isPublicBuilder(userId) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return false;
  const { data, error } = await supabase
    .from("builder_profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}

export async function listConversations() {
  const supabase = getSupabaseClient();
  if (!supabase) return { conversations: [], error: null };

  let { data, error } = await supabase.rpc("my_chat_inbox");
  if (error?.code === "PGRST202") ({ data, error } = await supabase.rpc("list_my_conversations"));
  if (error) return { conversations: [], error };
  const rows = (data || []).filter(isRenderableConversation);
  return { conversations: rewriteUrlsDeep(rows), error: null };
}

export async function fetchMessages(conversationId) {
  const supabase = getSupabaseClient();
  if (!supabase || !conversationId) return { messages: [], error: null };

  const columns = "id, conversation_id, sender_id, body, created_at, read_at, msg_type, meta";
  let { data, error } = await supabase.rpc("my_chat_history", { p_chat: conversationId })
    .select(columns).order("created_at", { ascending: true });
  if (error?.code === "PGRST202") {
    ({ data, error } = await supabase.from("messages").select(columns)
      .eq("conversation_id", conversationId).order("created_at", { ascending: true }));
  }
  if (error) return { messages: [], error };
  return { messages: data || [], error: null };
}

export async function sendMessage(conversationId, senderId, body) {
  const supabase = getSupabaseClient();
  if (!supabase) return { message: null, error: new Error("Supabase not configured") };

  const trimmed = (body || "").trim();
  if (!trimmed) return { message: null, error: new Error("Message is empty") };

  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: senderId, body: trimmed })
    .select("id, conversation_id, sender_id, body, created_at, read_at, msg_type, meta")
    .single();

  if (error) return { message: null, error };
  return { message: data, error: null };
}

export async function sendImageMessage(conversationId, senderId, file, caption = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { message: null, error: new Error("Supabase not configured") };
  if (!conversationId || !senderId) return { message: null, error: new Error("Missing conversation") };
  if (!file) return { message: null, error: new Error("No image selected") };

  const { url, path, error: upErr } = await uploadImage(supabase, {
    bucket: BUCKETS.chatMedia,
    userId: senderId,
    file,
    preset: IMAGE_PRESETS.portfolio,
  });
  if (upErr || !url) {
    return { message: null, error: upErr || new Error("Image upload failed") };
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      body: (caption || "").trim(),
      msg_type: "image",
      meta: { url, path },
    })
    .select("id, conversation_id, sender_id, body, created_at, read_at, msg_type, meta")
    .single();

  if (error) return { message: null, error };
  return { message: data, error: null };
}

export async function reportConversation(conversationId, reason) {
  const supabase = getSupabaseClient();
  if (!supabase) return { reportId: null, error: new Error("Supabase not configured") };
  if (!conversationId) return { reportId: null, error: new Error("No conversation to report") };

  const { data, error } = await supabase.rpc("report_conversation", {
    p_conversation: conversationId,
    p_reason: (reason || "").trim(),
  });
  if (error) return { reportId: null, error };
  return { reportId: data, error: null };
}

export async function haveIReportedConversation(conversationId) {
  const supabase = getSupabaseClient();
  if (!supabase || !conversationId) return false;
  const { data, error } = await supabase.rpc("have_i_reported_conversation", {
    p_conversation: conversationId,
  });
  if (error) return false;
  return Boolean(data);
}

export async function setConversationMuted(conversationId, muted) {
  const supabase = getSupabaseClient();
  if (!supabase) return { muted: !muted, error: new Error("Supabase not configured") };
  if (!conversationId) return { muted: !muted, error: new Error("Missing conversation") };
  const { data, error } = await supabase.rpc("set_conversation_muted", {
    p_conversation: conversationId,
    p_muted: Boolean(muted),
  });
  if (error) return { muted: !muted, error };
  return { muted: Boolean(data), error: null };
}


export async function searchPeople(query) {
  const supabase = getSupabaseClient();
  const q = String(query || "").trim().replace(/^@/, "");
  if (!supabase || q.length < 2) return { people: [], error: null };

  const { data, error } = await supabase.rpc("search_people", { p_query: q });
  if (error && isMissingFunction(error)) {
    const exact = await resolveProfileByUsername(q);
    return {
      people: exact
        ? [{ ...exact, is_builder: false, last_seen_at: null, conversation_id: null }]
        : [],
      error: null,
    };
  }
  if (error) return { people: [], error };
  return { people: rewriteUrlsDeep(data || []), error: null };
}

export async function getConversationQuota() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("my_conversation_quota");
  if (error) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return row || null;
}


export const SUPPORT_TOPICS = ["account", "report", "bug", "idea"];

export async function openSupportThread(topic = null) {
  const supabase = getSupabaseClient();
  if (!supabase) return { conversationId: null, error: new Error("Supabase not configured") };
  const { data, error } = await supabase.rpc("open_support_thread", { p_topic: topic || null });
  if (error) return { conversationId: null, error };
  return { conversationId: data, error: null };
}


const ANNOUNCEMENT_COLUMNS =
  "id, kind, title, body, link_url, link_label, event_starts_at, event_ends_at, created_at, hidden_at";

export async function fetchAnnouncementsSummary() {
  const supabase = getSupabaseClient();
  if (!supabase) return { summary: null, available: false };
  const { data, error } = await supabase.rpc("my_announcements_summary");
  if (error) return { summary: null, available: !isMissingFunction(error) };
  const row = Array.isArray(data) ? data[0] : data;
  return {
    summary: {
      unread: Number(row?.unread_count) || 0,
      muted: Boolean(row?.muted),
      latestId: row?.latest_id || null,
      latestTitle: row?.latest_title || "",
      latestAt: row?.latest_at || null,
    },
    available: true,
  };
}

export async function fetchAnnouncements({ includeHidden = false, limit = 50 } = {}) {
  const supabase = getSupabaseClient();
  if (!supabase) return { posts: [], error: null };
  let query = supabase
    .from("announcements")
    .select(ANNOUNCEMENT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (!includeHidden) query = query.is("hidden_at", null);
  const { data, error } = await query;
  if (error) return { posts: [], error };
  return { posts: (data || []).reverse(), error: null };
}

export async function markAnnouncementsRead() {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.rpc("mark_announcements_read");
}

export async function setAnnouncementsMuted(muted) {
  const supabase = getSupabaseClient();
  if (!supabase) return { muted: !muted, error: new Error("Supabase not configured") };
  const { data, error } = await supabase.rpc("set_announcements_muted", { p_muted: Boolean(muted) });
  if (error) return { muted: !muted, error };
  return { muted: Boolean(data), error: null };
}

export async function markConversationRead(conversationId) {
  const supabase = getSupabaseClient();
  if (!supabase || !conversationId) return;
  await supabase.rpc("mark_conversation_read", { conv: conversationId });
}

export function subscribeToConversation(conversationId, onInsert) {
  const supabase = getSupabaseClient();
  if (!supabase || !conversationId) return () => {};

  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => onInsert?.(payload.new)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToInbox(onChange) {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`messages:inbox:${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages" },
      (payload) => onChange?.(payload.new)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function changeChatFolder(chat, action) {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: new Error("Offline") };
  return supabase.rpc("change_chat_folder", {
    p_chat: chat.conversation_id, p_action: action, p_last: chat.last_message_at ?? null,
  });
}
