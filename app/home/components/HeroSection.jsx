"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
          const red = i >= 6;
          const lane = i % 6;
          const x = red ? 865 + lane * 40 : 294 + lane * 91 - lane * lane * 4;
          const bend = red ? 805 + lane * 12 : 671 + lane * 21;
          const y = 221 + i * 4;
          const d = `M300 ${y - 58} C395 ${y + 61} 560 ${y - 25} ${bend} ${y + 44} C${bend + 92} ${y + 102} ${(bend+x)/2 + 55} 422 ${x} 615`;
          return (
            <g key={i} stroke={red ? "#ff4431" : "#ffdaac"} fill="none" strokeLinecap="round"
              style={{ "--duration": (6 + (i*7%5)*.8)+"s", "--offset": (-i*1.73)+"s" }}>
              <path d={d} strokeWidth="14" opacity={.018 + speed*.009} />
              <path d={d} strokeWidth="5" opacity={.03 + speed*.022} />
              <path d={d} strokeWidth="1.4" opacity={.13 + speed*.095} />
              <g className={red ? "traffic-car away" : "traffic-car"} strokeDasharray={`${lengths[speed]} ${100-lengths[speed]}`}>
                <path d={d} pathLength="100" strokeWidth="6" opacity=".21" />
                <path d={d} pathLength="100" strokeWidth="1.65" stroke={red ? "#ff7159" : "#fff3da"} />
              </g>
            </g>
          );
        })}
      </g>
    </svg>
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
      <Traffic speed={speed} />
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
