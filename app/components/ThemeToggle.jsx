"use client";

import { GlassButton } from "../../lib/ui/GlassAction";


import { useTheme } from "../../lib/ui/useTheme";
import { Icon } from "../../lib/icons";
import { useT } from "../../lib/i18n/LanguageProvider";

export default function ThemeToggle() {
  const { theme, isLight, toggleTheme } = useTheme();
  const t = useT();

  return (
    <GlassButton
      type="button"
      onClick={toggleTheme}
      className="btn btn-ghost btn-icon"
      aria-label={t("common.toggleTheme")}
      title={t("common.toggleTheme")}
    >
      {theme && <Icon name={isLight ? "moon" : "sun"} size={17} />}
    </GlassButton>
  );
}
