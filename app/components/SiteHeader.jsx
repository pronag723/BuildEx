"use client";

import BrandName from "./BrandName";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useT } from "../../lib/i18n/LanguageProvider";
import { useSlidingIndicator } from "../../lib/ui/useSlidingIndicator";

export function Wordmark({ className = "" }) {
  return (
    <span className={`wordmark ${className}`}>
      <BrandName />
    </span>
  );
}

function HeaderNav({ children }) {
  const t = useT();
  const { containerRef, barRef } = useSlidingIndicator('[aria-current="page"]', {
    rememberAs: "site-header",
  });

  return (
    <nav
      ref={containerRef}
      aria-label={t("common.mainNav")}
      className="relative hidden lg:flex items-center gap-1"
    >
      {children}
      <span ref={barRef} className="slide-indicator nav-indicator" aria-hidden="true" />
    </nav>
  );
}

export const SCENE_EVENT = "site-header:scene";

export function announceScene() {
  window.dispatchEvent(new Event(SCENE_EVENT));
}

function useOverScene(sceneId, headerRef) {
  const [state, setState] = useState(sceneId ? "top" : null);

  useEffect(() => {
    if (!sceneId) {
      setState(null);
      return undefined;
    }
    const update = () => {
      const scene = document.getElementById(sceneId);
      if (!scene || !headerRef.current) {
        setState(null);
        return;
      }
      const over = scene.getBoundingClientRect().bottom > headerRef.current.offsetHeight;
      setState(!over ? null : window.scrollY > 0 ? "scrolled" : "top");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener(SCENE_EVENT, update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener(SCENE_EVENT, update);
    };
  }, [sceneId, headerRef]);

  return state;
}

export default function SiteHeader({ nav = null, actions = null, overScene = null }) {
  const t = useT();
  const headerRef = useRef(null);
  const sceneState = useOverScene(overScene, headerRef);

  return (
    <header
      ref={headerRef}
      className={sceneState ? "site-header on-scene" : "site-header"}
      data-over-scene={sceneState ?? undefined}
    >
      <div className="mx-auto flex h-full max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={t("common.logoHome")}
          className="flex-shrink-0 rounded-md"
        >
          <Wordmark />
        </Link>

        {nav && <HeaderNav>{nav}</HeaderNav>}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">{actions}</div>
      </div>
    </header>
  );
}
