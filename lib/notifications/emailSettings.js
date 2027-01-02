"use client";


import { getSupabaseClient } from "../supabase/client";

const LOCALES = ["en", "ru"];

export async function fetchMyEmailSettings() {
  const supabase = getSupabaseClient();
  if (!supabase) return { settings: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.rpc("get_my_email_settings");
  if (error) return { settings: null, error };
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return { settings: null, error: new Error("Profile not found") };
  return {
    settings: { emailOnMessage: row.email_on_message !== false, locale: row.locale || null },
    error: null,
  };
}

export async function setEmailOnMessage(userId, enabled) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return { error: new Error("Supabase not configured") };

  const { error } = await supabase
    .from("profiles")
    .update({ email_on_message: Boolean(enabled) })
    .eq("id", userId);
  return { error: error || null };
}

export async function saveMyLocale(userId, locale) {
  const supabase = getSupabaseClient();
  if (!supabase || !userId || !LOCALES.includes(locale)) return { error: null };

  const { error } = await supabase.from("profiles").update({ locale }).eq("id", userId);
  return { error: error || null };
}

export async function initMyLocale(locale) {
  const supabase = getSupabaseClient();
  if (!supabase || !LOCALES.includes(locale)) return { locale: null, error: null };

  const { data, error } = await supabase.rpc("init_my_locale", { p_locale: locale });
  if (error) return { locale: null, error };
  return { locale: data || null, error: null };
}

export async function changeEmailSubscription(token, action = "unsubscribe") {
  const supabase = getSupabaseClient();
  if (!supabase) return { emailOnMessage: null, error: new Error("Supabase not configured") };

  const { data, error } = await supabase.functions.invoke("email-unsubscribe", {
    body: { token, action },
  });
  if (error) {
    let code = null;
    try {
      const body = await error.context?.json?.();
      code = body?.error || null;
    } catch {
    }
    const wrapped = new Error(error.message || "Request failed");
    wrapped.code = code;
    return { emailOnMessage: null, error: wrapped };
  }
  return { emailOnMessage: Boolean(data?.email_on_message), error: null };
}
