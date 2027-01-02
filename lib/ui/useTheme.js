"use client";


import { useCallback, useEffect, useState } from "react";

const KEY = "theme";

function currentTheme() {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.toggle("light", theme === "light");
  root.classList.toggle("dark", theme !== "light");
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
  }
}

export function useTheme() {
  const [theme, setThemeState] = useState(null);

  useEffect(() => {
    setThemeState(currentTheme());
  }, []);

  const setTheme = useCallback((next) => {
    const value = typeof next === "function" ? next(currentTheme()) : next;
    const resolved = value === "light" ? "light" : "dark";
    applyTheme(resolved);
    setThemeState(resolved);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "light" ? "dark" : "light"));
  }, [setTheme]);

  return { theme, isLight: theme === "light", setTheme, toggleTheme };
}
