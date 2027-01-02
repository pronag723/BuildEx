"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseClient, isSupabaseConfigured } from "../supabase/client";
import { displayInfoFromUser, ensureProfile } from "./profile";
import { touchPresence } from "../presence/api";
import { withBase } from "../../app/home/utils";
import { translate } from "../i18n/translate.mjs";

const AuthContext = createContext({
  status: "loading",
  user: null,
  profile: null,
  profileLoaded: false,
  displayUser: null,
  configured: false,
  signInWithDiscord: async () => {},
  signInWithGoogle: async () => {},
  sendEmailCode: async () => {},
  verifyEmailCode: async () => {},
  signOut: async () => {},
  refresh: async () => {},
  updateProfile: () => {}
});

function buildOAuthRedirect(redirectPath) {
  if (typeof window === "undefined") return undefined;
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  const search = redirectPath ? `?redirect=${encodeURIComponent(redirectPath)}` : "";
  return `${window.location.origin}${base}/auth/callback${search}`;
}

const PROFILE_CACHE_KEY = "buildex-profile-cache";

function readCachedProfile(userId) {
  if (typeof window === "undefined" || !userId) return null;
  try {
    const raw = window.localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.userId !== userId) return null;
    return parsed.profile || null;
  } catch {
    return null;
  }
}

function writeCachedProfile(userId, profile) {
  if (typeof window === "undefined" || !userId) return;
  try {
    if (!profile) {
      window.localStorage.removeItem(PROFILE_CACHE_KEY);
      return;
    }
    window.localStorage.setItem(
      PROFILE_CACHE_KEY,
      JSON.stringify({ userId, profile })
    );
  } catch {}
}

function clearCachedProfile() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PROFILE_CACHE_KEY);
  } catch {}
}

export function AuthProvider({ children }) {
  const supabase = useMemo(() => getSupabaseClient(), []);
  const configured = isSupabaseConfigured;

  const [status, setStatus] = useState(configured ? "loading" : "unconfigured");
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const lastUserIdRef = useRef(null);

  const loadProfile = useCallback(
    async (nextUser) => {
      if (!supabase || !nextUser) {
        setProfile(null);
        setProfileLoaded(true);
        return;
      }
      const cached = readCachedProfile(nextUser.id);
      if (cached) setProfile(cached);

      const result = await ensureProfile(supabase, nextUser);
      const row = result?.profile || null;
      if (row) {
        setProfile(row);
        writeCachedProfile(nextUser.id, row);
      } else if (!cached) {
        setProfile(null);
      }
      setProfileLoaded(true);
    },
    [supabase]
  );

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;

    const hasPendingOAuthExchange =
      typeof window !== "undefined" &&
      (new URLSearchParams(window.location.search).has("code") ||
        /access_token=/.test(window.location.hash || ""));

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const sessionUser = session?.user || null;
      setUser(sessionUser);

      if (!sessionUser) {
        lastUserIdRef.current = null;
        setProfile(null);
        setProfileLoaded(true);
        if (hasPendingOAuthExchange && event === "INITIAL_SESSION") return;
        setStatus("unauthenticated");
        return;
      }

      setStatus("authenticated");
      if (sessionUser.id !== lastUserIdRef.current) {
        const cached = readCachedProfile(sessionUser.id);
        if (cached) setProfile(cached);
        lastUserIdRef.current = sessionUser.id;
        setProfileLoaded(false);
        setTimeout(() => {
          if (active) loadProfile(sessionUser);
        }, 0);
      }
    });

    const safety = setTimeout(() => {
      if (!active) return;
      setStatus((s) => (s === "loading" ? "unauthenticated" : s));
    }, hasPendingOAuthExchange ? 20000 : 6000);

    return () => {
      active = false;
      clearTimeout(safety);
      sub?.subscription?.unsubscribe();
    };
  }, [supabase, loadProfile]);

  useEffect(() => {
    if (!supabase) return undefined;
    let cancelled = false;

    async function resync() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (cancelled) return;
        if (error) {
          setStatus("unauthenticated");
          return;
        }
        const sessionUser = data?.session?.user || null;
        setUser(sessionUser);
        lastUserIdRef.current = sessionUser?.id || null;
        setStatus(sessionUser ? "authenticated" : "unauthenticated");
        if (sessionUser) {
          await loadProfile(sessionUser);
        } else {
          setProfile(null);
          setProfileLoaded(true);
        }
      } catch {
        if (!cancelled) setStatus("unauthenticated");
      }
    }

    function onPopState() {
      resync();
    }
    function onPageShow(event) {
      if (event.persisted) resync();
    }

    window.addEventListener("popstate", onPopState);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      cancelled = true;
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [supabase, loadProfile]);

  useEffect(() => {
    if (!supabase || status !== "authenticated" || !user?.id) return undefined;
    const uid = user.id;
    let cancelled = false;

    function ping() {
      if (cancelled) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      touchPresence(uid);
    }

    ping();
    const interval = setInterval(ping, 60000);

    function onVisibility() {
      if (document.visibilityState === "visible") ping();
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [supabase, status, user?.id]);

  const signInWithProvider = useCallback(
    async (provider, opts = {}) => {
      if (!supabase) {
        return { error: { message: translate("auth.notConfiguredShort") } };
      }
      const redirectTo = buildOAuthRedirect(opts.redirect || null);
      const scopes = provider === "discord" ? "identify email" : undefined;
      const queryParams = provider === "google" ? { prompt: "select_account" } : undefined;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo, scopes, queryParams }
      });
      return { error };
    },
    [supabase]
  );

  const signInWithDiscord = useCallback((opts) => signInWithProvider("discord", opts), [signInWithProvider]);
  const signInWithGoogle = useCallback((opts) => signInWithProvider("google", opts), [signInWithProvider]);

  const sendEmailCode = useCallback(
    async (email, { captchaToken } = {}) => {
      if (!supabase) {
        return { error: { message: translate("auth.notConfiguredShort") } };
      }
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true, captchaToken }
      });
      return { error };
    },
    [supabase]
  );

  const verifyEmailCode = useCallback(
    async (email, token) => {
      if (!supabase) {
        return { error: { message: translate("auth.notConfiguredShort") } };
      }
      const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
      return { error };
    },
    [supabase]
  );

  const signOut = useCallback(
    async (redirectTo) => {
      if (!supabase) return;
      if (profile && !profile.onboarding_completed_at && profile.id) {
        try {
          const { data: builderRow } = await supabase
            .from("builder_profiles")
            .select("id")
            .eq("id", profile.id)
            .maybeSingle();
          if (builderRow) await supabase.rpc("delete_incomplete_registration");
        } catch {}
      }
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
      setProfileLoaded(false);
      lastUserIdRef.current = null;
      setStatus("unauthenticated");
      clearCachedProfile();
      if (typeof window !== "undefined") {
        window.location.href = withBase(redirectTo || "/");
      }
    },
    [supabase, profile]
  );

  const refresh = useCallback(async () => {
    if (!supabase || !user) return;
    await loadProfile(user);
  }, [supabase, user, loadProfile]);

  const updateProfile = useCallback(
    (patch) => {
      if (!patch || typeof patch !== "object") return;
      setProfile((prev) => {
        const next = { ...(prev || {}), ...patch };
        const id = prev?.id || user?.id;
        if (id) writeCachedProfile(id, next);
        return next;
      });
    },
    [user?.id]
  );

  const displayUser = useMemo(() => displayInfoFromUser(user, profile), [user, profile]);

  const value = useMemo(
    () => ({
      status,
      user,
      profile,
      profileLoaded,
      displayUser,
      configured,
      signInWithDiscord,
      signInWithGoogle,
      sendEmailCode,
      verifyEmailCode,
      signOut,
      refresh,
      updateProfile
    }),
    [status, user, profile, profileLoaded, displayUser, configured, signInWithDiscord, signInWithGoogle, sendEmailCode, verifyEmailCode, signOut, refresh, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
