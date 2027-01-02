"use client";


import { useAuth } from "../auth/AuthContext";
import { saveMyLocale } from "../notifications/emailSettings";
import { useLanguage, useT } from "./LanguageProvider";
import { LANGS } from "./translate.mjs";

const NAMES = { en: "English", ru: "Русский" };

export default function LanguageSwitcher({ className = "" }) {
  const { lang, setLang } = useLanguage();
  const { status, user } = useAuth();
  const t = useT();
  const next = lang === "ru" ? "en" : "ru";

  function choose(code) {
    setLang(code);
    if (status === "authenticated" && user?.id) void saveMyLocale(user.id, code);
  }

  return (
    <>
      <div
        role="group"
        aria-label={t("common.language")}
        className={`lang-switch lang-switch-full ${className}`}
      >
        {LANGS.map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={lang === code}
            aria-label={NAMES[code]}
            onClick={() => choose(code)}
            className={`lang-switch-option ${lang === code ? "is-active" : ""}`}
          >
            {code.toUpperCase()}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => choose(next)}
        aria-label={t("common.languageToggle", {
          current: t(`common.langName.${lang}`),
          next: t(`common.langName.${next}`),
        })}
        className={`lang-switch lang-switch-compact ${className}`}
      >
        {lang.toUpperCase()}
      </button>
    </>
  );
}
