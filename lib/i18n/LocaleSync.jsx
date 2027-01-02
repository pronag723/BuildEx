"use client";


import { useEffect } from "react";
import { useAuth } from "../auth/AuthContext";
import { useLanguage } from "./LanguageProvider";
import { initMyLocale } from "../notifications/emailSettings";

const FLAG_PREFIX = "buildex-locale-init:";

export default function LocaleSync() {
  const { status, user } = useAuth();
  const { lang } = useLanguage();
  const userId = user?.id || null;

  useEffect(() => {
    if (status !== "authenticated" || !userId) return;
    const flag = FLAG_PREFIX + userId;
    try {
      if (window.localStorage.getItem(flag)) return;
    } catch {
    }
    let cancelled = false;
    initMyLocale(lang).then(({ locale }) => {
      if (cancelled || !locale) return;
      try {
        window.localStorage.setItem(flag, "1");
      } catch {}
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, userId]);

  return null;
}
