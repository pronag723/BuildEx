"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavActive, catalogNavItemsFor } from "./navItems";
import { useActiveAboutSection } from "./useActiveAboutSection";
import { AuthMobileControls } from "../../auth/components/AuthNavControls";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useIsBuilder } from "../../../lib/auth/useIsBuilder";
import { useUnread } from "../../../lib/chat/UnreadContext";
import { useT } from "../../../lib/i18n/LanguageProvider";

import { useEffect } from "react";
import { Icon } from "../../../lib/icons";
import { ArrowUpRight } from "lucide-react";

const icons = { builders: "grid", community: "users", messages: "chat", about: "book", becomeBuilder: "hammer" };
export default function CatalogMobileMenu({ mobileMenuOpen, setMobileMenuOpen }) {
  const pathname = usePathname();
  const aboutSection = useActiveAboutSection();
  const { status } = useAuth();
  const isBuilder = useIsBuilder();
  const { hasUnread } = useUnread();
  const navItems = catalogNavItemsFor(status === "authenticated", isBuilder);
  const t = useT();
  const close = () => setMobileMenuOpen(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const escape = event => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setMobileMenuOpen(false);
      document.getElementById("card-nav-toggle")?.focus();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [mobileMenuOpen, setMobileMenuOpen]);

  return (
    <div id="mobile-menu" className="cn-layer" inert={!mobileMenuOpen} aria-hidden={!mobileMenuOpen}>
      <div className="cn-backdrop" onClick={close} />
      <div className="cn-panel">
        <nav aria-label={t("common.mainNav")} className="cn-cards">
          {navItems.map((item, index) => (
            <Link
              key={item.key}
              href={item.path}
              onClick={close}
              aria-current={isNavActive(pathname, item.path, aboutSection) ? "page" : undefined}
              className="cn-card"
              data-section={item.key}
              style={{ "--order": index }}
            >
              <span className="cn-glyph">
                <Icon name={icons[item.key]} size={23} />
                {item.key === "messages" && hasUnread && (
                  <span className="cn-dot" aria-label={t("common.unreadMessages")} />
                )}
              </span>
              <span>{t(`nav.${item.key}`)}</span>
              <span className="cn-arrow" aria-hidden="true">
                <ArrowUpRight size={19} /><ArrowUpRight size={19} />
              </span>
            </Link>
          ))}
        </nav>
        {status === "authenticated" && (
          <div className="mt-2 flex flex-col gap-0.5 border-t border-line/10 pt-2 lg:hidden">
            <AuthMobileControls onAfter={close} />
          </div>
        )}
      </div>
    </div>
  );
}
