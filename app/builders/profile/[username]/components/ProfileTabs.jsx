"use client";

import { useRef } from "react";
import { motion, useMotionValue, useTransform, useSpring, useReducedMotion } from "motion/react";
import "./ProfileDock.css";
import { useT } from "../../../../../lib/i18n/LanguageProvider";
import { Icon } from "../../../../../lib/icons";

export const PROFILE_TABS = [
  { key: "works", icon: "grid" },
  { key: "prices", icon: "tag" },
  { key: "reviews", icon: "star" },
];


function DockIcon({ pointer, icon }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const scale = useTransform(pointer, x => {
    if (!ref.current || !Number.isFinite(x)) return 1;
    const rect = ref.current.getBoundingClientRect();
    const reach = Math.min(1, Math.abs(x - rect.left - rect.width / 2) / 160);
    return 1 + .4 * Math.cos(reach * Math.PI / 2) ** 2;
  });
  const spring = useSpring(scale, { mass: .1, stiffness: 150, damping: 12 });
  return (
    <motion.span ref={ref} className="profile-dock-icon" style={{ scale: reduce ? 1 : spring }}>
      <Icon name={icon} size={19} />
    </motion.span>
  );
}

export default function ProfileTabs({ tab, onChange, worksCount, reviewsCount, trailing = null }) {
  const t = useT();
  const counts = { works: worksCount, reviews: reviewsCount };
  const pointer = useMotionValue(Infinity);
  const reduce = useReducedMotion();

  function navigate(event, index) {
    const next = { ArrowRight: (index + 1) % 3, ArrowLeft: (index + 2) % 3, Home: 0, End: 2 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.currentTarget.parentElement.children[next].focus();
    onChange(PROFILE_TABS[next].key);
  }

  return (
    <div className="sticky top-[var(--header-h)] z-30 mt-5 flex flex-wrap items-center gap-3 py-2 lg:static lg:mt-7">
      <div role="tablist" aria-label={t("profile.tabs.label")} className="profile-dock"
        style={{ "--active-tab": PROFILE_TABS.findIndex(item => item.key === tab) }}
        onPointerMove={event => pointer.set(event.clientX)}
        onPointerLeave={() => pointer.set(Infinity)}
        onPointerCancel={() => pointer.set(Infinity)}>
        {PROFILE_TABS.map(({ key, icon }, i) => (
          <button key={key} type="button" role="tab" id={"profile-tab-" + key}
            aria-selected={tab === key} tabIndex={tab === key ? 0 : -1}
            aria-controls={"profile-panel-" + key}
            onKeyDown={event => navigate(event, i)}
            onFocus={event => {
              if (!event.currentTarget.matches(":focus-visible")) return;
              const box = event.currentTarget.getBoundingClientRect();
              pointer.set(box.left + box.width / 2);
            }}
            onBlur={() => pointer.set(Infinity)}
            onClick={event => {
              if (!reduce) event.currentTarget.firstElementChild.animate(
                [{ translate: "0 0" }, { translate: "0 -9px", offset: .36 }, { translate: "0 0", offset: .72 }, { translate: "0 -2px" }, { translate: "0 0" }],
                { duration: 380, easing: "ease-out" }
              );
              onChange(key);
            }}>
            <DockIcon icon={icon} pointer={pointer} />
            <span>{t("profile.tabs." + key)}</span>
            {counts[key] > 0 && <span className="hidden text-xs tabular-nums opacity-70 sm:inline">{counts[key]}</span>}
          </button>
        ))}
      </div>
      {trailing && <div className="hidden min-w-0 basis-full items-center justify-end gap-2 lg:flex">{trailing}</div>}
    </div>
  );
}
