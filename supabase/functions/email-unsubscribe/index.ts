
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { verifyUnsubscribeToken } from "../_shared/unsubscribeToken.ts";

const DEFAULT_SITE_URL = "https://buildex.builders";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = new URL(req.url);
  const siteUrl = (Deno.env.get("SITE_URL") || DEFAULT_SITE_URL).replace(/\/+$/, "");

  if (req.method === "GET") {
    const token = url.searchParams.get("token") ?? "";
    return Response.redirect(`${siteUrl}/unsubscribe/?token=${encodeURIComponent(token)}`, 302);
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("UNSUBSCRIBE_SECRET") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!secret || !supabaseUrl || !serviceKey) {
    console.error("email-unsubscribe: UNSUBSCRIBE_SECRET or platform secrets are missing");
    return json({ error: "Server is not configured" }, 500);
  }

  let token: unknown = url.searchParams.get("token");
  let enable = false;
  if ((req.headers.get("content-type") ?? "").includes("application/json")) {
    const body = await req.json().catch(() => null) as { token?: unknown; action?: unknown } | null;
    if (body && typeof body.token === "string") token = body.token;
    enable = body?.action === "resubscribe";
  }

  const userId = await verifyUnsubscribeToken(token, secret);
  if (!userId) return json({ error: "invalid_token" }, 400);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await admin
    .from("profiles")
    .update({ email_on_message: enable })
    .eq("id", userId);
  if (error) {
    console.error("email-unsubscribe: update failed:", error.message);
    return json({ error: "update_failed" }, 500);
  }

  return json({ ok: true, email_on_message: enable });
});
