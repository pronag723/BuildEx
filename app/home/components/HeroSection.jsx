"use client";

import { getSupabaseClient } from '../../../lib/supabase/client';
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Users, Activity, CalendarDays } from "lucide-react";
import { useT } from "../../../lib/i18n/LanguageProvider";
import "./TrafficHero.css";

const speeds = ["1/15", "1/4", "1", "4", "15", "30"];
const lengths = [2, 6, 18, 46, 75, 100];

// Each lane approaches the same bend. Paired headlights travel toward the viewer.
function Traffic({ speed }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg className="traffic-art" aria-hidden="true" viewBox="0 0 1240 570" preserveAspectRatio="none">
      <defs>
        <linearGradient id={uid} x1="0" x2="0.35" y1="0" y2="1">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".22" stopColor="white" stopOpacity=".45" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <mask id={uid+"-fade"}><rect width="1240" height="570" fill={`url(#${uid})`} /></mask>
      </defs>
      <g mask={`url(#${uid}-fade)`}>
        {Array.from({ length: 12 }, (_, i) => {
          const outbound = i >= 6;
          const lane = i % 6;
          const x = outbound ? 865 + lane * 40 : 294 + lane * 91 - lane * lane * 4;
          const bend = outbound ? 805 + lane * 12 : 671 + lane * 21;
          const y = 221 + i * 4;
          const d = `M300 ${y - 58} C395 ${y + 61} 560 ${y - 25} ${bend} ${y + 44} C${bend + 92} ${y + 102} ${(bend+x)/2 + 55} 422 ${x} 615`;
          return (
            <g key={i} stroke={outbound ? "var(--bx-trail)" : "#ffdaac"} fill="none" strokeLinecap="round"
              style={{ "--duration": (6 + (i*7%5)*.8)+"s", "--offset": (-i*1.73)+"s" }}>
              <path d={d} strokeWidth="14" opacity={.018 + speed*.009} />
              <path d={d} strokeWidth="5" opacity={.03 + speed*.022} />
              <path d={d} strokeWidth="1.4" opacity={.13 + speed*.095} />
              <g className={outbound ? "traffic-car away" : "traffic-car"} strokeDasharray={`${lengths[speed]} ${100-lengths[speed]}`}>
                <path d={d} pathLength="100" strokeWidth="6" opacity=".21" />
                <path d={d} pathLength="100" strokeWidth="1.65" stroke={outbound ? "color-mix(in srgb, var(--bx-trail), white 22%)" : "#fff3da"} />
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function useCardDrag() {
  const list = useRef(null);
  const drag = useRef(null);

  function stop() {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    cancelAnimationFrame(current.frame);
    current.card.removeAttribute("data-dragging");
    if (current.card.hasPointerCapture(current.id)) current.card.releasePointerCapture(current.id);
  }

  useEffect(() => {
    const root = list.current;
    function reset() {
      stop();
      for (const card of root.children) card.style.removeProperty("translate");
    }
    const observer = new ResizeObserver(reset);
    observer.observe(root);
    window.addEventListener("resize", reset);
    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener("resize", reset);
    };
  }, []);

  function start(e) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    const card = e.currentTarget;
    card.setPointerCapture(e.pointerId);
    card.dataset.dragging = "";
    const rect = card.getBoundingClientRect();
    const [left, top] = (card.style.translate || "0px 0px").split(" ").map(parseFloat);
    const d = drag.current = {
      card, id: e.pointerId, x: e.clientX, y: e.clientY,
      originX: e.clientX + window.scrollX - left,
      originY: e.clientY + window.scrollY - (top || 0)
    };
    const baseX = rect.left + window.scrollX - left;
    const baseY = rect.top + window.scrollY - (top || 0);
    const header = document.querySelector(".site-header")?.offsetHeight || 0;
    function draw() {
      if (drag.current !== d) return;
      const edge = 48;
      const dy = Math.max(0, d.y - innerHeight + edge) - Math.max(0, edge - d.y);
      if (dy) window.scrollBy({top: Math.sign(dy) * Math.min(16, Math.ceil(Math.abs(dy)/3)), behavior: "instant"});
      const x = Math.max(4-baseX, Math.min(document.documentElement.clientWidth-rect.width-baseX-4, d.x+scrollX-d.originX));
      const y = Math.max(header+6-baseY, Math.min(document.documentElement.scrollHeight-rect.height-baseY-6, d.y+scrollY-d.originY));
      card.style.translate = x+"px "+y+"px";
      d.frame = requestAnimationFrame(draw);
    }
    d.frame = requestAnimationFrame(draw);
  }
  return {list, handlers: {
    onPointerDown: start,
    onPointerMove(e) {
      if (drag.current?.id === e.pointerId) {
        drag.current.x = e.clientX;
        drag.current.y = e.clientY;
      }
    },
    onLostPointerCapture: stop,
    onDoubleClick: e => e.currentTarget.style.removeProperty("translate")
  }};
}

function SiteStats() {
  const {list, handlers} = useCardDrag();
  const { lang } = useT();
  const [stats, setStats] = useState(null);
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await client.rpc("home_site_totals");
      if (active && !error) setStats(data);
    }
    refresh();
    const timer = setInterval(refresh, 120000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  const ru = lang === "ru";
  const locale = ru ? "ru-RU" : "en-GB";
  const number = n => n == null ? "—" : n.toLocaleString(locale);
  const updated = new Date(process.env.NEXT_PUBLIC_SITE_BUILD).toLocaleDateString(locale, {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC"
  });
  const items = [
    [Users, ru ? "Билдеры" : "Builders", number(stats?.builders)],
    [Activity, ru ? "Визиты" : "Visits", number(stats?.visits)],
    [CalendarDays, ru ? "Обновление" : "Updated", updated]
  ];
  return (
    <dl ref={list} className="traffic-stats">
      {items.map(([Icon, label, value]) => (
        <div key={label} {...handlers} title={ru ? "Перетащите · Двойной щелчок вернёт на место" : "Drag to move · Double-click to reset"}>
          <dt><Icon size={14} aria-hidden="true" />{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function HeroSection({ catalog = false }) {
  const t = useT();
  const [speed, setSpeed] = useState(3);
  const target = catalog ? "#builders" : "/#builders";
  const seconds = t.lang === "ru" ? "с" : "s";
  const value = speeds[speed] + " " + seconds;
  return (
    <section id="hero" className="traffic-hero on-scene">
      <div className="traffic-art-frame"><Traffic speed={speed} /></div>
      <div className="traffic-layout">
        <div className="traffic-copy">
          <h1 className="font-mark">{t("about.hero.titleLine1")} {t("about.hero.titleLine2")}<br />{t("about.hero.titleAccent")}</h1>
          <p>{t("about.hero.caption")}</p>
          <div className="traffic-links">
            <Link href={target}>{t("about.browseBuilders")}</Link>
            <Link href={catalog ? "/about" : "#how-it-works"}>{t("about.how.heading")} <ArrowUpRight size={16} /></Link>
          </div>
        </div>
        <div className="traffic-dial">
          {catalog && <SiteStats />}
          <label><span>{t("about.hero.shutter")}</span><b>{value}</b>
            <input type="range" min="0" max="5" value={speed} aria-valuetext={value}
              aria-label={t("about.hero.shutter")} onChange={e => setSpeed(Number(e.target.value))} />
          </label>
          <div className="traffic-scale">
            {speeds.map((item, index) => (
              <button type="button" key={item} aria-pressed={index === speed} onClick={() => setSpeed(index)}>{item}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
