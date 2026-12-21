"use client";

import BrandName from "../../components/BrandName";
import { Heart, MessageSquare, Eye, IdCard } from "lucide-react";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { useTheme } from "../../../lib/ui/useTheme";
import SpotlightCard from "./SpotlightCard";

export default function Passport({ children, stats, builder = false }) {
  const { isLight } = useTheme();
  const t = useT();
  const metrics = [
    [Heart, "likes", stats?.likesTotal],
    [MessageSquare, "reviews", stats?.reviewsCount],
    [Eye, "views", stats?.viewsTotal],
  ];
  return (
    <SpotlightCard className="passport" theme={isLight ? "light" : "dark"}
      intensity={0.15} spotlightSize={240} softness={0.7} shape="circle"
      borderGlow={0.6} proximity={80} smoothing={0.3} grain={0} ambient={false} flare>
      <div className="passport-head"><IdCard size={19} aria-hidden="true" /><BrandName /> / {t(builder ? "profile.passport.builder" : "profile.passport.member")}</div>
      {children}
      {builder && <dl className="passport-data">
        {metrics.map(([Icon, key, value]) => (
          <div key={key} className="flex flex-col gap-1">
            <dt className="text-xs text-ink-2">{t("profile.passport." + key)}</dt>
            <dd className="order-first flex flex-wrap items-center gap-1 text-lg font-semibold tabular-nums sm:gap-2 sm:text-2xl">
              <Icon size={16} aria-hidden="true" />{value?.toLocaleString(t.lang) ?? "—"}
            </dd>
          </div>
        ))}
      </dl>}
    </SpotlightCard>
  );
}
