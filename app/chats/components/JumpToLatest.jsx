"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { useT } from "../../../lib/i18n/LanguageProvider";

export default function JumpToLatest({ scrollRef }) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => setVisible(el.scrollHeight - el.clientHeight - el.scrollTop > 24);
    const resize = new ResizeObserver(update);
    const observe = () => {
      resize.disconnect();
      resize.observe(el);
      for (const child of el.children) resize.observe(child);
      update();
    };
    const changes = new MutationObserver(observe);
    changes.observe(el, { childList: true });
    observe();
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      clearTimeout(timer.current);
      resize.disconnect();
      changes.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [scrollRef]);

  function jump() {
    clearTimeout(timer.current);
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  if (!visible) return null;
  return (
    <button className="bx-jump" type="button" aria-label={t("chat.jumpLatest")}
      onPointerDown={e => {
        if (e.button === 0) timer.current = setTimeout(jump, 250);
      }}
      onPointerCancel={() => clearTimeout(timer.current)}
      onPointerLeave={() => clearTimeout(timer.current)}
      onPointerUp={() => clearTimeout(timer.current)}
      onClick={jump}>
      <ArrowDown size={20} />
    </button>
  );
}
