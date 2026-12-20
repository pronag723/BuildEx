"use client";

import { useUnread } from "../../../lib/chat/UnreadContext";
import { useT } from "../../../lib/i18n/LanguageProvider";
import LanguageSwitcher from "../../../lib/i18n/LanguageSwitcher";
import AuthNavControls from "../../auth/components/AuthNavControls";
import SiteHeader from "../../components/SiteHeader";
import ThemeToggle from "../../components/ThemeToggle";
import "./CardNav.css";

export default function CatalogNavbar({ mobileMenuOpen, setMobileMenuOpen, overScene = null }) {
  const { hasUnread } = useUnread();
  const t = useT();
  const actions = (
    <>
      <LanguageSwitcher />
      <ThemeToggle />
      <AuthNavControls />
      <button
        type="button"
        id="card-nav-toggle"
        className="cn-toggle"
        aria-label={mobileMenuOpen ? t("common.closeMenu") : t("common.openMenu")}
        aria-expanded={mobileMenuOpen}
        aria-controls="mobile-menu"
        onClick={() => setMobileMenuOpen(v => !v)}
      >
        <span className="cn-lines" aria-hidden="true" />
        <span className="cn-words" aria-hidden="true">
          <span>{t("common.openMenu")}</span>
          <span>{t("common.closeMenu")}</span>
        </span>
        {hasUnread && <span className="cn-dot" aria-label={t("common.unreadMessages")} />}
      </button>
    </>
  );
  return <SiteHeader actions={actions} overScene={overScene} />;
}
