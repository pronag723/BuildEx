"use client";


import { useEffect } from "react";
import { useAuth } from "../auth/AuthContext";
import { getSupabaseClient } from "../supabase/client";
import { classifyVisit, deviceClass, looksAutomated, shouldReplaceTouch } from "./classify.mjs";

const VISIT_KEY = "bx-visit";
const TOUCH_KEY = "bx-touch";
const NO_TRACK_KEY = "bx-no-track";
const SENT_PREFIX = "bx-signup-src:";

const UNTRACKED_PATH = /\/(?:auth\/callback|unsubscribe)\/?$/;
const LOCAL_HOST = /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\]|.+\.local|.+\.localhost|.+\.test)$/i;

function read(storage, key) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}

function write(storage, key, value) {
  try {
    window[storage].setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readTouch() {
  try {
    const parsed = JSON.parse(read("localStorage", TOUCH_KEY) || "null");
    return parsed && typeof parsed.channel === "string" ? parsed : null;
  } catch {
    return null;
  }
}

function trackingAllowed() {
  if (typeof window === "undefined") return false;
  if (LOCAL_HOST.test(window.location.hostname)) return false;
  if (looksAutomated(navigator.userAgent, navigator.webdriver)) return false;
  return read("localStorage", NO_TRACK_KEY) !== "1";
}

function recordVisit() {
  if (!trackingAllowed() || UNTRACKED_PATH.test(window.location.pathname)) return;
  if (read("sessionStorage", VISIT_KEY)) return;
  if (!write("sessionStorage", VISIT_KEY, "1")) return;

  const touch = classifyVisit({
    href: window.location.href,
    referrer: document.referrer,
    host: window.location.host,
  });
  if (!touch) return;

  if (shouldReplaceTouch(readTouch(), touch)) {
    write("localStorage", TOUCH_KEY, JSON.stringify({ ...touch, at: new Date().toISOString() }));
  }

  const supabase = getSupabaseClient();
  if (!supabase) return;
  supabase
    .rpc("record_site_visit", {
      p_channel: touch.channel,
      p_source: touch.source,
      p_medium: touch.medium,
      p_campaign: touch.campaign,
      p_referrer_host: touch.referrer_host,
      p_landing_path: touch.landing_path,
      p_device: deviceClass(navigator.userAgent, navigator.maxTouchPoints || 0),
      p_lang: navigator.language || null,
    })
    .then(() => {}, () => {});
}

let signupAttempted = false;

function recordSignupSource(userId) {
  if (signupAttempted || !userId) return;
  if (read("localStorage", SENT_PREFIX + userId)) return;
  const touch = readTouch();
  if (!touch) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;
  signupAttempted = true;
  supabase
    .rpc("record_signup_source", {
      p_channel: touch.channel,
      p_source: touch.source,
      p_medium: touch.medium,
      p_campaign: touch.campaign,
      p_referrer_host: touch.referrer_host,
      p_landing_path: touch.landing_path,
      p_first_seen_at: touch.at || null,
    })
    .then(({ error }) => {
      if (!error) write("localStorage", SENT_PREFIX + userId, "1");
    }, () => {});
}

export default function TrafficRecorder() {
  const { status, user, profile, profileLoaded } = useAuth();

  useEffect(() => {
    const timer = window.setTimeout(recordVisit, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (status !== "authenticated" || !profileLoaded || !profile) return;
    if (profile.is_admin === true) {
      write("localStorage", NO_TRACK_KEY, "1");
      return;
    }
    if (!trackingAllowed()) return;
    recordSignupSource(user?.id);
  }, [status, profileLoaded, profile, user?.id]);

  return null;
}
