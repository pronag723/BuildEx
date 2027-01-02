"use client";


import { getSupabaseClient } from "../supabase/client";
import { rewriteUrlsDeep } from "../supabase/storageUrl";


export async function listAdminBuilders(search = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { builders: [], error: null };

  const { data, error } = await supabase.rpc("admin_list_builders", {
    p_search: search || null,
  });
  if (error) return { builders: [], error };
  return { builders: rewriteUrlsDeep(data || []), error: null };
}

export async function setBuilderHidden(builderId, hidden, reason = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { hidden: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("admin_set_builder_hidden", {
    p_builder: builderId,
    p_hidden: hidden,
    p_reason: reason || null,
  });
  if (error) return { hidden: null, error };
  return { hidden: data === true, error: null };
}

export async function listBuilderPortfolio(builderId) {
  const supabase = getSupabaseClient();
  if (!supabase || !builderId) return { images: [], error: null };

  const { data, error } = await supabase
    .from("portfolio_images")
    .select("id, url, position, alt")
    .eq("builder_id", builderId)
    .order("position", { ascending: true });

  if (error) return { images: [], error };
  return { images: rewriteUrlsDeep(data || []), error: null };
}

export async function removePortfolioImage(imageId) {
  const supabase = getSupabaseClient();
  if (!supabase) return { removed: false, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("admin_remove_portfolio_image", {
    p_image: imageId,
  });
  if (error) return { removed: false, error };
  return { removed: data === true, error: null };
}

export async function listBuilderWorks(builderId) {
  const supabase = getSupabaseClient();
  if (!supabase || !builderId) return { works: [], error: null };

  const { data, error } = await supabase
    .from("works")
    .select(
      "id, title, position, likes_count, views_count, created_at, removed_at, removed_reason, " +
        "photos:portfolio_images!portfolio_images_work_id_fkey(id, url, position, alt)"
    )
    .eq("builder_id", builderId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) return { works: [], error };
  const works = (data || []).map((w) => ({
    ...w,
    photos: (w.photos || []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
  }));
  return { works: rewriteUrlsDeep(works), error: null };
}

export async function setWorkRemoved(workId, removed, reason = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { removed: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("admin_set_work_removed", {
    p_work: workId,
    p_removed: removed,
    p_reason: reason || null,
  });
  if (error) return { removed: null, error };
  return { removed: data === true, error: null };
}


export async function listReviewReports(status = "open") {
  const supabase = getSupabaseClient();
  if (!supabase) return { reports: [], error: null };

  const { data, error } = await supabase.rpc("admin_list_review_reports", {
    p_status: status || "open",
  });
  if (error) return { reports: [], error };
  return { reports: rewriteUrlsDeep(data || []), error: null };
}

export async function listAdminReviews(search = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { reviews: [], error: null };

  const { data, error } = await supabase.rpc("admin_list_reviews", {
    p_search: search || null,
  });
  if (error) return { reviews: [], error };
  return { reviews: rewriteUrlsDeep(data || []), error: null };
}

export async function setReviewHidden(reviewId, hidden, reason = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { hidden: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("admin_set_review_hidden", {
    p_review: reviewId,
    p_hidden: hidden,
    p_reason: reason || null,
  });
  if (error) return { hidden: null, error };
  return { hidden: data === true, error: null };
}

export async function resolveReviewReport(reportId, status, note = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: new Error("Supabase not configured") };

  const { error } = await supabase.rpc("admin_resolve_review_report", {
    p_report: reportId,
    p_status: status,
    p_note: note || null,
  });
  return { error: error || null };
}


export async function listConversationReports(status = "open") {
  const supabase = getSupabaseClient();
  if (!supabase) return { reports: [], error: null };

  const { data, error } = await supabase.rpc("admin_list_conversation_reports", {
    p_status: status || "open",
  });
  if (error) return { reports: [], error };
  return { reports: rewriteUrlsDeep(data || []), error: null };
}

export async function resolveConversationReport(reportId, status, note = "") {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: new Error("Supabase not configured") };

  const { error } = await supabase.rpc("admin_resolve_conversation_report", {
    p_report: reportId,
    p_status: status,
    p_note: note || null,
  });
  return { error: error || null };
}

export async function getAdminConversationMessages(conversationId) {
  const supabase = getSupabaseClient();
  if (!supabase || !conversationId) return { messages: [], error: null };

  const { data, error } = await supabase.rpc("admin_get_conversation_messages", {
    p_conversation: conversationId,
  });
  if (error) return { messages: [], error };
  return { messages: rewriteUrlsDeep(data || []), error: null };
}


export const CONVERSATIONS_PAGE_SIZE = 40;

export async function listAdminConversations({ search = "", before = null } = {}) {
  const supabase = getSupabaseClient();
  if (!supabase) return { conversations: [], error: null };

  const { data, error } = await supabase.rpc("admin_list_conversations", {
    p_search: search || null,
    p_before: before || null,
    p_limit: CONVERSATIONS_PAGE_SIZE,
  });
  if (error) return { conversations: [], error };
  return { conversations: rewriteUrlsDeep(data || []), error: null };
}


export async function getTrafficSummary(days = 30) {
  const supabase = getSupabaseClient();
  if (!supabase) return { summary: null, error: null };

  let tz = "UTC";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
  }

  const { data, error } = await supabase.rpc("admin_traffic_summary", {
    p_days: days,
    p_tz: tz,
  });
  if (error) return { summary: null, error };
  return { summary: rewriteUrlsDeep(data || null), error: null };
}


const USERS_PAGE_SIZE = 200;

const USER_COLUMNS =
  "id, username, display_name, avatar_url, created_at, last_seen_at, is_admin, builder:builder_profiles!builder_profiles_id_fkey(id, is_hidden)";
const USER_SOURCE_EMBED =
  ", signup:signup_sources!signup_sources_user_id_fkey(channel, source, referrer_host, campaign)";

export async function listAdminUsers(search = "", sort = "newest") {
  const supabase = getSupabaseClient();
  if (!supabase) return { users: [], error: null };

  const run = (columns) => {
    let query = supabase.from("profiles").select(columns);
    query =
      sort === "active"
        ? query.order("last_seen_at", { ascending: false, nullsFirst: false })
        : query.order("created_at", { ascending: false });
    query = query.limit(USERS_PAGE_SIZE);

    const term = (search || "").trim();
    if (term) {
      const safe = term.replace(/[,()]/g, "");
      if (safe) {
        query = query.or(`username.ilike.%${safe}%,display_name.ilike.%${safe}%`);
      }
    }
    return query;
  };

  let { data, error } = await run(USER_COLUMNS + USER_SOURCE_EMBED);
  if (error) ({ data, error } = await run(USER_COLUMNS));
  if (error) return { users: [], error };

  const users = (data || []).map((row) => ({
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    created_at: row.created_at,
    last_seen_at: row.last_seen_at || null,
    is_admin: row.is_admin === true,
    is_builder: Boolean(row.builder),
    is_hidden: row.builder?.is_hidden === true,
    signup: (Array.isArray(row.signup) ? row.signup[0] : row.signup) || null,
  }));

  return { users: rewriteUrlsDeep(users), error: null };
}


export const SUPPORT_STATUSES = ["open", "waiting", "closed"];

export async function listSupportThreads(status = "open") {
  const supabase = getSupabaseClient();
  if (!supabase) return { threads: [], error: null };
  const { data, error } = await supabase.rpc("admin_list_support_threads", {
    p_status: status || null,
  });
  if (error) return { threads: [], error };
  return { threads: rewriteUrlsDeep(data || []), error: null };
}

export async function setSupportClosed(conversationId, closed) {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: new Error("Supabase not configured") };
  const { error } = await supabase.rpc("admin_set_support_closed", {
    p_conversation: conversationId,
    p_closed: Boolean(closed),
  });
  return { error: error || null };
}


export async function getAnnouncementAudience() {
  const supabase = getSupabaseClient();
  if (!supabase) return { count: null, error: null };
  const { data, error } = await supabase.rpc("admin_announcement_audience");
  if (error) return { count: null, error };
  return { count: Number(data) || 0, error: null };
}

export async function publishAnnouncement(post) {
  const supabase = getSupabaseClient();
  if (!supabase) return { id: null, error: new Error("Supabase not configured") };
  const { data, error } = await supabase.rpc("admin_publish_announcement", {
    p_kind: post.kind || "post",
    p_title: post.title || "",
    p_body: post.body || "",
    p_link_url: post.linkUrl || null,
    p_link_label: post.linkLabel || null,
    p_event_starts_at: post.kind === "event" ? post.startsAt || null : null,
    p_event_ends_at: post.kind === "event" ? post.endsAt || null : null,
    p_notify: post.notify !== false,
  });
  if (error) return { id: null, error };
  return { id: data, error: null };
}

export async function setAnnouncementHidden(id, hidden) {
  const supabase = getSupabaseClient();
  if (!supabase) return { error: new Error("Supabase not configured") };
  const { error } = await supabase.rpc("admin_set_announcement_hidden", {
    p_id: id,
    p_hidden: Boolean(hidden),
  });
  return { error: error || null };
}
