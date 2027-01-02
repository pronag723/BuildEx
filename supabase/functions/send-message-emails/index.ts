
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { renderMessageEmail } from "./email.ts";
import { safeEqual } from "../_shared/safeEqual.ts";
import { signUnsubscribeToken } from "../_shared/unsubscribeToken.ts";

const RESEND_URL = "https://api.resend.com/emails";
const BATCH_SIZE = 20;
const SEND_GAP_MS = 600;

interface ClaimedEmail {
  community?: boolean;
  email_id: string;
  attempt: number;
  recipient_id: string;
  recipient_email: string;
  locale: string | null;
  conversation_id: string;
  sender_name: string | null;
  preview_kind: string | null;
  preview_text: string | null;
  unread_count: number | null;
}

interface Outcome {
  sent: boolean;
  providerId?: string;
  error?: string;
  retryable?: boolean;
}

interface Config {
  supabaseUrl: string;
  serviceKey: string;
  resendKey: string;
  from: string;
  siteUrl: string;
  unsubscribeSecret: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function readConfig(): { config?: Config; missing: string[] } {
  const values = {
    supabaseUrl: Deno.env.get("SUPABASE_URL") ?? "",
    serviceKey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    resendKey: Deno.env.get("RESEND_API_KEY") ?? "",
    from: Deno.env.get("EMAIL_FROM") ?? "",
    siteUrl: (Deno.env.get("SITE_URL") ?? "").replace(/\/+$/, ""),
    unsubscribeSecret: Deno.env.get("UNSUBSCRIBE_SECRET") ?? "",
  };
  const names: Record<keyof Config, string> = {
    supabaseUrl: "SUPABASE_URL",
    serviceKey: "SUPABASE_SERVICE_ROLE_KEY",
    resendKey: "RESEND_API_KEY",
    from: "EMAIL_FROM",
    siteUrl: "SITE_URL",
    unsubscribeSecret: "UNSUBSCRIBE_SECRET",
  };
  const missing = (Object.keys(values) as (keyof Config)[])
    .filter((key) => !values[key])
    .map((key) => names[key]);
  return missing.length ? { missing } : { config: values, missing };
}

async function deliver(row: ClaimedEmail, config: Config): Promise<Outcome> {
  let token: string;
  try {
    token = await signUnsubscribeToken(row.recipient_id, config.unsubscribeSecret);
  } catch (error) {
    return { sent: false, error: `Could not sign unsubscribe token: ${String(error)}`, retryable: false };
  }

  const chatUrl = row.community ? config.siteUrl + "/community/?s=chat" : `${config.siteUrl}/chats/?c=${encodeURIComponent(row.conversation_id)}`;
  const unsubscribeUrl = `${config.siteUrl}/unsubscribe/?token=${encodeURIComponent(token)}`;
  const settingsUrl = `${config.siteUrl}/account/?section=danger`;
  const oneClickUrl =
    `${config.supabaseUrl.replace(/\/+$/, "")}/functions/v1/email-unsubscribe?token=${encodeURIComponent(token)}`;

  const subject = row.locale === "en" ? "BuildEx · New messages in general chat" : "BuildEx · Новые сообщения в общем чате";
  const stop = row.locale === "en" ? "Unsubscribe from message emails" : "Отписаться от писем о сообщениях";
  const email = row.community ? {
    subject,
    text: [subject, chatUrl, stop, unsubscribeUrl].join("\n"),
    html: `<p><a href="${chatUrl}">${subject}</a></p><p><a href="${unsubscribeUrl}">${stop}</a></p>`,
  } : renderMessageEmail({
    locale: row.locale,
    senderName: row.sender_name,
    previewKind: row.preview_kind,
    previewText: row.preview_text,
    unreadCount: row.unread_count,
    chatUrl,
    unsubscribeUrl,
    settingsUrl,
  });

  let response: Response;
  try {
    response = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.resendKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `message-email/${row.email_id}`,
      },
      body: JSON.stringify({
        from: config.from,
        to: [row.recipient_email],
        subject: email.subject,
        html: email.html,
        text: email.text,
        headers: {
          "List-Unsubscribe": `<${oneClickUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        tags: [{ name: "category", value: "message_notification" }],
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    return { sent: false, error: `Network error calling Resend: ${String(error)}`, retryable: true };
  }

  const body = await response.json().catch(() => ({})) as { id?: string; name?: string; message?: string };
  if (response.ok && body.id) return { sent: true, providerId: body.id };

  const detail = `Resend ${response.status}${body.name ? ` ${body.name}` : ""}: ${body.message ?? response.statusText}`;
  const retryable =
    response.status === 429 ||
    response.status >= 500 ||
    (response.status === 409 && body.name === "concurrent_idempotent_requests");
  return { sent: false, error: detail, retryable };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const { config, missing } = readConfig();
  if (!config) {
    console.error("send-message-emails: missing secrets:", missing.join(", "));
    return json({ error: "Server is not configured", missing }, 500);
  }

  const admin = createClient(config.supabaseUrl, config.serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: cronSecret, error: secretError } = await admin.rpc("message_emails_cron_secret");
  if (secretError || typeof cronSecret !== "string" || !cronSecret) {
    console.error("send-message-emails: cron secret unavailable:", secretError?.message ?? "empty");
    return json({ error: "Server is not configured", missing: ["message_emails_cron_secret (run migration 0104)"] }, 500);
  }
  if (!safeEqual(req.headers.get("x-cron-secret") ?? "", cronSecret)) {
    return json({ error: "Unauthorized" }, 401);
  }

  const { data, error } = await admin.rpc("claim_message_emails", { p_limit: BATCH_SIZE });
  if (error) {
    console.error("send-message-emails: claim failed:", error.message);
    return json({ error: `Could not claim emails: ${error.message}` }, 500);
  }

  const rows = (data ?? []) as ClaimedEmail[];
  if (rows.length < BATCH_SIZE) {
    const community = await admin.rpc("claim_community_mail", { p_limit: BATCH_SIZE - rows.length });
    if (community.error) console.warn("Community mail unavailable", community.error.code);
    for (const item of community.data ?? []) rows.push({ ...item, community:true, attempt:1 });
  }
  const summary = { claimed: rows.length, sent: 0, retrying: 0, failed: 0 };

  for (const [index, row] of rows.entries()) {
    if (index > 0) await sleep(SEND_GAP_MS);
    const outcome = await deliver(row, config);
    const { data: status, error: completeError } = row.community
      ? await admin.rpc("finish_community_mail", { p_id: row.email_id, p_sent: outcome.sent })
      : await admin.rpc("complete_message_email", {
      p_id: row.email_id,
      p_sent: outcome.sent,
      p_provider_id: outcome.providerId ?? null,
      p_error: outcome.error ?? null,
      p_retryable: outcome.retryable ?? true,
    });
    if (completeError) {
      console.error(`send-message-emails: could not record ${row.email_id}:`, completeError.message);
    }
    if (outcome.sent) summary.sent += 1;
    else if (status === "pending") summary.retrying += 1;
    else summary.failed += 1;
    if (!outcome.sent) console.warn(`send-message-emails: ${row.email_id} attempt ${row.attempt}: ${outcome.error}`);
  }

  return json(summary);
});
