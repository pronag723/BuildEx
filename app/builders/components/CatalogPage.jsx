"use client";

import { getSupabaseClient as pointsClient } from "../../../lib/supabase/client";
import LatticeLoader from "../../components/LatticeLoader";
import BrandName from "../../components/BrandName";
import { GlassButton } from "../../../lib/ui/GlassAction";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  filterBuilders,
  sortBuilders,
  ITEMS_PER_PAGE,
  DEFAULT_SORT,
  EXPERIENCE_OPTIONS,
} from "../data/builders";
import { fetchBuilders } from "../data/fetchBuilders";
import { resolveFeedSeed } from "../data/feedOrder";
import { useFavorites } from "../../../lib/favorites/FavoritesContext";
import { useScrollLock } from "../../../lib/useScrollLock";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { Icon } from "../../../lib/icons";

import HeroSection from "../../home/components/HeroSection";
import CatalogNavbar from "./CatalogNavbar";
import CatalogMobileMenu from "./CatalogMobileMenu";
import CatalogSearch from "./CatalogSearch";
import CatalogSort from "./CatalogSort";
import FiltersMobileModal from "./FiltersMobileModal";
import BuilderComparison from "./BuilderComparison";
import { Columns2 } from "lucide-react";
import BuilderGrid from "./BuilderGrid";
import { BecomeBuilderBanner, BecomeBuilderInline, useBuilderPrompt } from "./BecomeBuilderPrompt";
import PaginationControls from "./PaginationControls";
import SiteFooter from "../../home/components/SiteFooter";


function parseArray(value) {
  return value ? value.split(",").filter(Boolean) : [];
}

function serializeArray(arr) {
  return arr.length > 0 ? arr.join(",") : null;
}

function readParamsFromLocation() {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

function currentFeedPath() {
  if (typeof window === "undefined") return "/";
  return window.location.pathname;
}


export default function CatalogPage() {
  const t = useT();

  const [params, setParams] = useState(() => readParamsFromLocation());

  useEffect(() => {
    setParams(readParamsFromLocation());
    const onPop = () => setParams(readParamsFromLocation());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const query = params.get("q") || "";
  const minYears = EXPERIENCE_OPTIONS.includes(Number(params.get("exp"))) ? Number(params.get("exp")) : 0;
  const selectedBuildTypes = useMemo(() => parseArray(params.get("type")), [params]);
  const favoritesOnly = params.get("fav") === "1";
  const sort = params.get("sort") || DEFAULT_SORT;

  const [feedSeed, setFeedSeed] = useState(0);
  useEffect(() => {
    setFeedSeed(resolveFeedSeed());
  }, []);

  const { favoriteIds, canFavorite } = useFavorites();

  const [comparison, setComparison] = useState(null);
  const [builders, setBuilders] = useState([]);
  const [benefits,setBenefits] = useState(new Map());
  useEffect(()=>{
    let active=true;
    async function refresh(){
      const [{data},videos]=await Promise.all([pointsClient()?.rpc("bp_catalog") || {},pointsClient()?.rpc("catalog_videos") || {}]);
      const versions=new Map(videos.data?.map(v=>[v.person,v.version]));
      if(active && data) setBenefits(new Map(data.map(row=>[row.person,{...row,video:versions.get(row.person)}])));
    }
    refresh();
    const timer=setInterval(refresh,60000);
    return ()=>{active=false;clearInterval(timer)};
  },[]);
  const [loadState, setLoadState] = useState("working");
  const buildersLoading = loadState === "working";
  useEffect(() => {
    if (loadState !== "done") return;
    const id = setTimeout(() => setLoadState(null), 1200);
    return () => clearTimeout(id);
  }, [loadState]);

  useEffect(() => {
    let cancelled = false;
    setLoadState('working');
    fetchBuilders().then(({ builders: rows, error }) => {
      if (cancelled) return;
      setBuilders(rows || []);
      setLoadState(error ? "error" : "done");
    }).catch(() => { if (!cancelled) setLoadState("error"); });
    return () => {
      cancelled = true;
    };
  }, []);

  const [pageCount, setPageCount] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useScrollLock(mobileMenuOpen);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") { setMobileMenuOpen(false); setMobileFiltersOpen(false); }
    }
    function onResize() { if (window.innerWidth >= 1024) setMobileMenuOpen(false); }
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => { document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); };
  }, []);

  useEffect(() => {
    setPageCount(1);
  }, [params]);

  const updateURL = useCallback((updates) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);

      Object.entries(updates).forEach(([key, value]) => {
        if (
          value === null ||
          value === undefined ||
          value === "" ||
          value === 0 ||
          (Array.isArray(value) && value.length === 0)
        ) {
          next.delete(key);
        } else {
          next.set(key, Array.isArray(value) ? value.join(",") : String(value));
        }
      });

      const qs = next.toString();
      const url = `${currentFeedPath()}${qs ? `?${qs}` : ""}`;
      window.history.replaceState(window.history.state, "", url);
      return next;
    });
  }, []);

  const handleQueryChange = useCallback(
    (value) => updateURL({ q: value }),
    [updateURL]
  );

  const handleExperienceChange = useCallback(
    (years) => updateURL({ exp: years === minYears ? null : years }),
    [minYears, updateURL]
  );

  const handleBuildTypeToggle = useCallback(
    (type) => {
      const next = selectedBuildTypes.includes(type)
        ? selectedBuildTypes.filter((t) => t !== type)
        : [...selectedBuildTypes, type];
      updateURL({ type: serializeArray(next) });
    },
    [selectedBuildTypes, updateURL]
  );

  const handleFavoritesToggle = useCallback(
    () => updateURL({ fav: favoritesOnly ? null : "1" }),
    [favoritesOnly, updateURL]
  );

  const handleSortChange = useCallback(
    (value) => updateURL({ sort: value === DEFAULT_SORT ? null : value }),
    [updateURL]
  );

  const handleClearAll = useCallback(() => {
    window.history.replaceState(window.history.state, "", currentFeedPath());
    setParams(new URLSearchParams());
  }, []);

  const effectiveFavoritesOnly = favoritesOnly && canFavorite;

  const filteredBuilders = useMemo(() => {
    const filtered = filterBuilders(builders, {
      query,
      minYears,
      buildTypes: selectedBuildTypes,
    });
    const scoped = effectiveFavoritesOnly
      ? filtered.filter((b) => favoriteIds.has(`builder:${b.id}`))
      : filtered;
    const rows = sortBuilders(scoped, sort, feedSeed).map(b=>({...b,points:benefits.get(b.id)}));
    const boosted = b => Number(Boolean(b.points?.perks.some(p=>p==="Boost" || p==="Premium")));
    return sort===DEFAULT_SORT ? rows.sort((a,b)=>boosted(b)-boosted(a)) : rows;
  }, [benefits, builders, query, minYears, selectedBuildTypes, sort, feedSeed, effectiveFavoritesOnly, favoriteIds]);

  const visibleBuilders = useMemo(
    () => filteredBuilders.slice(0, pageCount * ITEMS_PER_PAGE),
    [filteredBuilders, pageCount]
  );

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (minYears) n++;
    if (selectedBuildTypes.length) n++;
    if (effectiveFavoritesOnly) n++;
    return n;
  }, [minYears, selectedBuildTypes, effectiveFavoritesOnly]);

  const hasNarrowing = activeFilterCount > 0 || Boolean(query);

  const builderPrompt = useBuilderPrompt();

  const filterProps = {
    minYears,
    onExperienceChange: handleExperienceChange,
    selectedBuildTypes,
    onBuildTypeToggle: handleBuildTypeToggle,
    favoritesOnly,
    onFavoritesToggle: handleFavoritesToggle,
    canFavorite,
    favoriteCount: favoriteIds.size,
    onClearAll: handleClearAll,
    activeFilterCount,
  };

  return (
    <div className="catalog-root">
      <CatalogNavbar overScene="hero" mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      <CatalogMobileMenu mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />

      <main>
        <HeroSection catalog />
        {loadState && (
          <div className="lattice-notice">
            <LatticeLoader status={loadState} />
            {loadState === "error" && (
              <button type="button" className="btn btn-secondary btn-sm ml-2 pointer-events-auto" onClick={() => window.location.reload()}>
                {t("common.tryAgain")}
              </button>
            )}
          </div>
        )}
        <div className="bx-catalog-paper">
        <div id="builders" className="scroll-mt-[var(--header-h)] mx-auto max-w-7xl px-4 pb-16 pt-7 sm:px-6 sm:pb-24 sm:pt-10 lg:px-8">

          <header className="sr-only">
            <h2 className="feed-title">
              {t.rich("catalog.heading", {
                accent: <span className="accent-word">{t("catalog.headingAccent")}</span>,
              })}
            </h2>
          </header>


          <div className="flex gap-2">
            <CatalogSearch query={query} onQueryChange={handleQueryChange} />
            <button type="button" className="btn btn-primary h-11 px-3" aria-haspopup="dialog"
              aria-label={t("catalog.compare.title")} title={t("catalog.compare.title")}
              disabled={builders.length < 2}
              onClick={() => setComparison(filteredBuilders[0] || builders[0])}>
              <Columns2 size={17} /><span className="hidden md:inline">{t("catalog.compare.title")}</span>
            </button>
            <GlassButton material="clear" pull={false}
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className={`btn btn-secondary h-11 px-3.5 sm:px-4 ${
                activeFilterCount > 0 ? "!border-red-500/50" : ""
              }`}
              aria-label={t("catalog.openFilters")}
              aria-expanded={mobileFiltersOpen}
              aria-controls="catalog-filter-drawer"
            >
              <Icon name="filters" size={16} />
              <span className="hidden xs:inline">{t("catalog.filters")}</span>
              {activeFilterCount > 0 && (
                <span className="min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-[#e52e3e] text-white text-[11px] font-semibold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </GlassButton>
          </div>


          <div
            className="quick-filters hide-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:flex-wrap"
            role="group"
            aria-label={t("catalog.experience")}
          >
            <button
              type="button"
              className="tag-toggle"
              aria-pressed={minYears === 0}
              onClick={() => updateURL({ exp: null })}
            >
              {t("catalog.experienceAny")}
            </button>
            {EXPERIENCE_OPTIONS.map((y) => (
              <button
                key={y}
                type="button"
                className="tag-toggle"
                aria-pressed={minYears === y}
                onClick={() => handleExperienceChange(y)}
              >
                {t("catalog.experienceAtLeast", { count: y })}
              </button>
            ))}
          </div>

          {builderPrompt.mode === "banner" && <BecomeBuilderBanner onDismiss={builderPrompt.dismiss} />}


          <div className="relative z-30 mb-4 mt-6 flex min-h-[2rem] items-center justify-between gap-3 sm:mb-5">
            <p className="min-w-0 truncate text-sm text-ink-2" aria-live="polite">
              {!buildersLoading && (
                <>
                  {t.rich("catalog.found", {
                    count: filteredBuilders.length,
                    n: <span className="font-semibold text-ink">{filteredBuilders.length}</span>,
                  })}
                  {query && (
                    <span className="ml-1">
                      {t.rich("catalog.forQuery", {
                        q: <span className="text-ink">&ldquo;{query}&rdquo;</span>,
                      })}
                    </span>
                  )}
                </>
              )}
            </p>

            <div className="flex flex-shrink-0 items-center gap-1">
              {hasNarrowing && (
                <GlassButton type="button" onClick={handleClearAll} className="btn btn-ghost btn-sm">
                  {t("catalog.clearAll")}
                </GlassButton>
              )}
              <CatalogSort sort={sort} onSortChange={handleSortChange} />
            </div>
          </div>


          {comparison && <BuilderComparison builders={builders} first={comparison}
            second={filteredBuilders.find(b => b.id !== comparison.id)}
            close={() => setComparison(null)} />}
          <BuilderGrid
            onCompare={builders.length > 1 ? setComparison : null}
            builders={visibleBuilders}
            loading={buildersLoading}
            hasNarrowing={hasNarrowing}
            onClearAll={handleClearAll}
            inline={builderPrompt.mode === "inline" ? <BecomeBuilderInline /> : null}
          />

          {!buildersLoading && (
            <PaginationControls
              total={filteredBuilders.length}
              shown={visibleBuilders.length}
              onLoadMore={() => setPageCount((p) => p + 1)}
            />
          )}
        </div>
        </div>
      </main>


      <FiltersMobileModal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        resultCount={filteredBuilders.length}
        {...filterProps}
      />


      <SiteFooter
        intro={t.rich("catalog.intro", {
          brand: <strong className="font-semibold text-ink-2"><BrandName /></strong>,
          about: <Link href="/about/" className="underline underline-offset-2 hover:text-ink">{t("catalog.introAbout")}</Link>,
          privacy: <Link href="/legal/privacy/" className="underline underline-offset-2 hover:text-ink">{t("catalog.introPrivacy")}</Link>,
        })}
      />
    </div>
  );
}
