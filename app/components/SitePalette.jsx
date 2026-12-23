"use client";

import { useEffect } from "react";
import { useAuth } from "../../lib/auth/AuthContext";

export const defaults = { ex: "#58d6a0", version: "#58d6a0", trail: "#419b78" };

export function paletteFor(user) {
  const values = user?.user_metadata?.site_palette;
  const colors = { ...defaults };
  for (const key of Object.keys(colors)) {
    const value = values?.[key];
    if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) colors[key] = value;
  }
  return colors;
}

export function SitePalette() {
  const { user } = useAuth();
  useEffect(() => {
    const root = document.documentElement.style;
    for (const [key, color] of Object.entries(paletteFor(user))) {
      root.setProperty("--bx-" + key, color);
    }
  }, [user]);
  return null;
}
