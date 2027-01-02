"use client";

import { GlassLink } from "../../lib/ui/GlassAction";



import SiteHeader from "../components/SiteHeader";
import ThemeToggle from "../components/ThemeToggle";
import LanguageSwitcher from "../../lib/i18n/LanguageSwitcher";
import { useT } from "../../lib/i18n/LanguageProvider";

export default function LegalHeader() {
  const t = useT();
  return (
    <SiteHeader
      actions={
        <>
          <LanguageSwitcher />
          <ThemeToggle />
          <GlassLink href="/legal/" className="btn btn-ghost btn-sm">
            {t("footer.legalCenter")}
          </GlassLink>
        </>
      }
    />
  );
}
