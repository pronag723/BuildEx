"use client";

import {CatalogVideo} from "../../../lib/ui/CatalogVideo";
import {PerkBadges} from "../../../lib/ui/PerkArt";
import { useColors, cardStyle, Nameplate } from "../../../lib/ui/ProfileColors";
import { useRef, useState } from "react";
import QuickLook from "./QuickLook";
import Link from "next/link";
import { publicAsset } from "../../home/utils";
import { useFavorites } from "../../../lib/favorites/FavoritesContext";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { Icon } from "../../../lib/icons";
import Avatar from "../../../lib/ui/Avatar";
import SaveButton from "../../../lib/ui/SaveButton";
import { experienceLabel } from "../profile/[username]/components/profileText";

// One builder in the feed. The whole card is the link to their profile, so it
// carries no separate "View profile" button: what it spends its space on is
// the work (a swipeable strip of their portfolio) and the few facts a client
// scans for — who they are, how much they have shown, how long they have built.
export default function BuilderCard({ builder, onCompare }) {
  const t = useT();
  const colors = useColors(builder.id);
  const countReviews = builder.reviewsCount ?? 0;
  const rating = builder.ratingAvg?.toLocaleString(t.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const previews = builder.portfolio.slice(0, 6);
  const count = previews.length;
  const buildCount = builder.portfolio.length;

  const [index, setIndex] = useState(0);
  const touchStartX = useRef(null);

  const { canFavorite, isFavorite, toggleFavorite } = useFavorites();
  const favorited = isFavorite(builder.id, "builder");

  // How long they have been building (builder_profiles.building_since).
  const experience = experienceLabel(builder.building_since, t);

  // Everything inside the card that is interactive must not follow its link.
  const stop = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const go = (e, dir) => {
    stop(e);
    setIndex((i) => (i + dir + count) % count);
  };

  const selectSlide = (e, nextIndex) => {
    stop(e);
    setIndex(nextIndex);
  };

  const onTouchStart = (event) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (event) => {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (startX == null || endX == null || Math.abs(endX - startX) < 36 || count < 2) return;
    setIndex((current) => (endX < startX ? (current + 1) % count : (current - 1 + count) % count));
  };

  const overlayButton =
    "flex items-center justify-center rounded-lg bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70";

  return (
    <article
      style={{...cardStyle(colors), ...(builder.points?.perks.includes("Partner") ? {borderColor:"#dbb765"} : builder.points?.perks.includes("Premium") ? {borderColor:"#cdd6e2"} : {})}}
      className="builder-card relative card group flex flex-col overflow-hidden"
    >
      <Link aria-label={builder.display_name} className="absolute inset-0 z-[1]" href={`/builders/profile?u=${encodeURIComponent(builder.username)}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} />
      {/* ── Portfolio strip ─────────────────────────────────────────────── */}
      <div
        className="group/media card-carousel relative aspect-[4/3] flex-shrink-0 overflow-hidden bg-raised"

      >
        {count === 0 ? (
          <div className="block-grid flex h-full w-full items-center justify-center px-2 text-center text-xs text-ink-3">
            {t("card.portfolioSoon")}
          </div>
        ) : (
          <div
            className="card-carousel-track flex h-full w-full"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {previews.map((p, i) => (
              <div key={p.id} className="relative h-full w-full flex-shrink-0 overflow-hidden">
                <img
                  src={publicAsset(p.thumbnail)}
                  alt={i === index ? p.title : ""}
                  className="builder-card-img h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}
          </div>
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label={t("card.previousBuild")}
              onClick={(e) => go(e, -1)}
              className={`carousel-arrow absolute left-2 top-1/2 z-10 h-8 w-8 -translate-y-1/2 ${overlayButton}`}
            >
              <Icon name="chevronLeft" size={18} />
            </button>
            <button
              type="button"
              aria-label={t("card.nextBuild")}
              onClick={(e) => go(e, 1)}
              className={`carousel-arrow absolute right-2 top-1/2 z-10 h-8 w-8 -translate-y-1/2 ${overlayButton}`}
            >
              <Icon name="chevronRight" size={18} />
            </button>

            {/* Slide position */}
            <div
              className="absolute bottom-2.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1"
              role="tablist"
              aria-label={t("card.portfolioImages")}
            >
              {previews.map((p, i) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={(event) => selectSlide(event, i)}
                  role="tab"
                  aria-selected={i === index}
                  aria-label={t("card.showImage", { n: i + 1 })}
                  className={`carousel-progress-indicator h-1.5 rounded-full shadow-[0_0_2px_rgba(0,0,0,0.4)] ${
                    i === index ? "w-4 bg-white" : "w-1.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Presence — only when the builder is actually online (a real
            heartbeat on profiles.last_seen_at, see lib/presence). */}
        {builder.online && (
          <div
            className="absolute left-2 top-2 z-10 flex h-6 items-center gap-1.5 rounded-md bg-black/55 px-1.5 text-[11px] font-medium text-white backdrop-blur-sm xs:px-2"
            title={t("card.onlineNow")}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span className="hidden xs:inline">{t("card.online")}</span>
            <span className="sr-only xs:hidden">{t("card.onlineNow")}</span>
          </div>
        )}

        {canFavorite && (
          // stopPropagation: the card is a link, and the bookmark must not follow it.
          <SaveButton
            saved={favorited}
            onToggle={() => toggleFavorite(builder.id, "builder")}
            stopPropagation
            aria-label={favorited ? t("card.removeFavorite") : t("card.addFavorite")}
            title={favorited ? t("card.removeFavorite") : t("card.addFavorite")}
            className={`absolute right-2 top-2 z-20 h-8 w-8 ${overlayButton}`}
          />
        )}
      </div>

      {/* ── Builder ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col gap-2.5 p-3 sm:p-4">
        <div className="flex items-center gap-2.5">
          <Avatar
            src={builder.avatar}
            name={builder.display_name}
            className="h-8 w-8 text-sm sm:h-9 sm:w-9"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <p className="min-w-0 truncate text-sm font-semibold leading-tight sm:text-[15px]">
                <Nameplate colors={colors}>{builder.display_name}</Nameplate>
              </p>
              <Icon
                name="arrowRight"
                size={14}
                className="hidden flex-shrink-0 -translate-x-1 text-ink-3 opacity-0 transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 sm:block"
              />
            </div>
            {builder.points?.video && <CatalogVideo id={builder.id} version={builder.points.video}/>}
            {builder.points?.perks?.length > 0 && <div className="flex flex-wrap gap-1 mt-1 text-[11px] text-ink-2">
              <PerkBadges perks={builder.points.perks}/>
            </div>}
            <p className="mt-0.5 truncate text-xs text-ink-3">
              @{builder.username}
              {buildCount > 0 && (
                <span className="hidden xs:inline">
                  {" · "}
                  {t("card.builds", { count: buildCount })}
                </span>
              )}
            </p>
          </div>
        </div>

        {buildCount > 0 && <QuickLook builder={builder} works={builder.portfolio} />}

        {onCompare && (
          <button type="button" className="relative z-10 rounded-xl border border-line/15 px-2 py-2 text-sm font-medium hover:bg-line/10"
            onClick={() => onCompare(builder)} aria-haspopup="dialog">
            {t("catalog.compare.short")}
          </button>
        )}

        {experience && (
          <p className="flex items-center gap-1.5 truncate text-xs text-ink-3">
            <Icon name="briefcase" size={13} className="flex-shrink-0" />
            {experience}
          </p>
        )}

        {/* The wrapper carries the "not on the narrowest cards" rule. Putting
            `hidden xs:block` on the paragraph itself would beat the
            `display: -webkit-box` that line-clamp needs. */}
        {builder.bio && (
          <div className="hidden xs:block">
            <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-2">{builder.bio}</p>
          </div>
        )}
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-line/10 pt-3 text-xs text-ink-2">
          <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-ink">
            <Icon name="star" size={14} filled={!!rating} className={rating ? "text-amber-400" : "text-ink-3"} />
            {rating ?? "—"} <span className="font-normal text-ink-3">/ 5</span>
          </span>
          <span>{countReviews ? `${countReviews} ${t("profile.stats.reviews", { count: countReviews })}` : t("card.noReviews")}</span>
        </footer>
      </div>
    </article>
  );
}
