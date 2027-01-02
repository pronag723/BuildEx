"use client";


import {
  createContext,
  createElement,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_LANG,
  STORAGE_KEY,
  detectLang,
  interpolate,
  lookup,
  normalizeLang,
  richParts,
  setCurrentLang,
} from "./translate.mjs";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const LanguageContext = createContext({ lang: DEFAULT_LANG, setLang: () => {} });

function readInitialLang() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "ru") return stored;
  } catch {
  }
  const nav = typeof navigator !== "undefined" ? navigator : null;
  return detectLang(nav ? nav.languages || [nav.language] : []);
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(DEFAULT_LANG);

  const apply = useCallback((next) => {
    const value = normalizeLang(next);
    setCurrentLang(value);
    setLangState(value);
    if (typeof document !== "undefined") document.documentElement.lang = value;
  }, []);

  useIsomorphicLayoutEffect(() => {
    apply(readInitialLang());
    document.documentElement.classList.remove("i18n-pending");
  }, [apply]);

  useEffect(() => {
    function onStorage(event) {
      if (event.key === STORAGE_KEY && (event.newValue === "en" || event.newValue === "ru")) {
        apply(event.newValue);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [apply]);

  const setLang = useCallback(
    (next) => {
      const value = normalizeLang(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, value);
      } catch {
      }
      apply(value);
    },
    [apply]
  );

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

function makeT(lang) {
  const t = (key, vars) => interpolate(lookup(lang, key, vars), vars);
  t.rich = (key, vars) =>
    createElement(Fragment, null, ...richParts(lookup(lang, key, vars), vars));
  t.lang = lang;
  return t;
}

export function useT() {
  const { lang } = useContext(LanguageContext);
  return useMemo(() => makeT(lang), [lang]);
}
