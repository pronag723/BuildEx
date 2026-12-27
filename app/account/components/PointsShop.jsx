"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Zap,
  Crown,
  Handshake,
} from "lucide-react";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { GlassButton } from "../../../lib/ui/GlassAction";
import LatticeLoader from "../../components/LatticeLoader";

import WinterPass from "./WinterPass";
import SpotlightCard from "./SpotlightCard";
import "./PointsShop.css";
const icons = { Boost: Zap, Premium: Crown, Partner: Handshake };

export default function PointsShop() {
  const { lang } = useT();
  const ru = lang === "ru";
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [confirm, ask] = useState(null);
  const rail = useRef(null);
  const [page, setPage] = useState(0);
  const lock = useRef(false);
  const run = useCallback(async (action = null) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(false);
    try {
      let result = await getSupabaseClient().rpc("bp_winter", {
        p_action: action,
      });
      if (result.error?.code === "PGRST202" && !action?.startsWith("winter_")) {
        result = await getSupabaseClient().rpc("bp_shop", {p_action: action});
      }
      if (result.error) throw result.error;
      setData(result.data);
      return true;
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
      ask(null);
    }
  }, []);
  useEffect(() => {
    run();
  }, [run]);
  const date = (value) =>
    new Date(value).toLocaleDateString(lang, { timeZone: "UTC" });
  const copy = ru
    ? {
        publish: "Опубликуй 3 работы",
        collection: "Опубликуй 6 работ",
        review: "Получи отзыв на 4 или 5 звёзд",
        Boost: "Приоритет в рекомендуемых",
        Premium: "Серебряная рамка и значок Premium",
        Partner: "Золотая рамка и бейдж Partner без верификации",
      }
    : {
        publish: "Publish 3 builds",
        collection: "Publish 6 builds",
        review: "Receive a 4 or 5 star review",
        Boost: "Priority in recommended listings",
        Premium: "Silver frame and Premium badge",
        Partner: "Gold frame and Partner badge without verification",
      };
  if (!data && busy) return <><WinterPass data={{quests: []}} ru={ru} busy /><LatticeLoader /></>;
  return (
    <>
      {!data && <WinterPass data={{quests: []}} ru={ru} busy />}
      {error && (
        <div role="alert" className="card p-4">
          {ru
            ? "Магазин недоступен или условия изменились. "
            : "Shop unavailable or conditions changed. "}
          <button className="underline" disabled={busy} onClick={() => run()}>
            {ru ? "Обновить" : "Refresh"}
          </button>
        </div>
      )}
      {data && (
        <>
          <SpotlightCard
            className="shop-balance card"
            spotlightColor="#ffffff"
            intensity={0.15}
            spotlightSize={240}
            softness={0.7}
            shape="circle"
            borderGlow={0.6}
            proximity={80}
            smoothing={0.3}
            grain={0}
            ambient={false}
            flare
          >
            <section className="p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-semibold">BuildEx Coins</h1>
                <span className="rounded-full border border-line/20 px-3 py-1 text-sm">
                  {data.rank ||
                    (ru ? "Нет профиля билдера" : "No builder profile")}
                </span>
              </div>
              <div className="flex items-center gap-3 text-4xl font-semibold">
                <Coins size={29} style={{ color: "#429aff" }} />
                {data.balance}
              </div>
              <p className="text-sm text-ink-2">
                {ru ? "Сезон" : "Season"} {data.season.slice(0, 4)} · Q
                {Math.ceil(Number(data.season.slice(5, 7)) / 3)} ·{" "}
                {ru ? "Новые задания с" : "New quests on"} {date(data.end)} UTC
              </p>
              <details className="text-sm text-ink-2">
                <summary className="cursor-pointer">
                  {ru ? "Как получить ранг?" : "How ranks work"}
                </summary>
                <p className="my-2">
                  {ru
                    ? "Учитываются работы со скриншотами, число отзывов и средняя оценка за всё время."
                    : "Based on builds with screenshots, reviews and average rating across all seasons."}
                </p>
                {[
                  "Novice · 0",
                  "Advanced · 3 / 1 / 4.0 ★",
                  "Expert · 6 / 3 / 4.3 ★",
                  "Master · 12 / 8 / 4.7 ★",
                ].map((x) => (
                  <div key={x}>{x}</div>
                ))}
              </details>
            </section>
          </SpotlightCard>
          <WinterPass data={data} busy={busy} run={run} ru={ru} />
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {ru ? "Сезонные задания" : "Season quests"}
              </h2>
              <div className="flex gap-2">
                {[-1, 1].map((dir) => (
                  <button
                    key={dir}
                    className="shop-glass rounded-full p-2 disabled:opacity-40"
                    aria-label={
                      dir < 0
                        ? ru
                          ? "Назад"
                          : "Previous"
                        : ru
                          ? "Далее"
                          : "Next"
                    }
                    disabled={
                      page + dir < 0 ||
                      page + dir >= Math.ceil(data.quests.length / 2)
                    }
                    onClick={() =>
                      rail.current.scrollTo({
                        left: (page + dir) * rail.current.clientWidth,
                      })
                    }
                  >
                    {dir < 0 ? (
                      <ChevronLeft size={18} />
                    ) : (
                      <ChevronRight size={18} />
                    )}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-sm text-ink-2">
              {ru
                ? "За сезон учитываются работы со скриншотами и видимые отзывы. Забери награды до конца сезона. Баланс BuildEx Coins сохранится."
                : "Builds with screenshots and visible reviews count. Claim rewards before the season ends. BuildEx Coins carries over."}
            </p>
            <div
              ref={rail}
              className="quest-rail"
              onScroll={({ currentTarget: r }) =>
                setPage(Math.round(r.scrollLeft / r.clientWidth))
              }
            >
              {data.quests.map((q) => {
                const percent = Math.min(
                  100,
                  Math.floor((q.progress * 100) / q.goal),
                );
                return (
                  <div
                    key={q.code}
                    className="shop-glass shop-tile rounded-2xl p-4 flex flex-wrap gap-3 items-center"
                  >
                    <div className="flex-1 min-w-[160px] text-sm">
                      {copy[q.code]} · {q.progress}/{q.goal}{" "}
                      <strong className="quest-percent">{percent}%</strong>
                      <div className="mt-2 h-1.5 rounded-full bg-line/10 overflow-hidden">
                        <div
                          className="h-full quest-bar"
                          style={{ width: percent + "%" }}
                        />
                      </div>
                    </div>
                    <GlassButton
                      className="btn btn-primary coin-price btn-sm"
                      disabled={busy || q.claimed || q.progress < q.goal}
                      onClick={() => run(q.code)}
                    >
                      {q.claimed
                        ? "✓ "
                        : q.progress === q.goal
                          ? ru
                            ? "Забрать "
                            : "Claim "
                          : ""}
                      +{q.reward} BuildEx Coins
                    </GlassButton>
                  </div>
                );
              })}
            </div>
          </section>
          {!data.rank && (
            <p>
              {ru
                ? "Для обмена нужен открытый профиль билдера."
                : "A public builder profile is required."}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {data.offers.map((o) => {
              const Icon = icons[o.code];
              return (
                <section
                  key={o.code}
                  className="shop-glass shop-tile rounded-2xl flex flex-col gap-3 p-4"
                >
                  <Icon size={22} />
                  <h3 className="font-semibold">
                    {o.code} · {o.days} {ru ? "дн." : "days"}
                  </h3>
                  <p className="flex-1 text-sm text-ink-2">{copy[o.code]}</p>
                  {o.expires ? (
                    <span className="text-sm">
                      {ru ? "До " : "Until "}
                      {date(o.expires)}
                    </span>
                  ) : confirm === o.code ? (
                    <>
                      <GlassButton
                        className="btn btn-primary coin-price btn-sm"
                        disabled={busy}
                        onClick={() => run(o.code)}
                      >
                        {ru ? "Списать " : "Spend "}
                        {o.cost} BuildEx Coins
                      </GlassButton>
                      <button disabled={busy} onClick={() => ask(null)}>
                        {ru ? "Отмена" : "Cancel"}
                      </button>
                    </>
                  ) : (
                    <GlassButton
                      className="btn btn-primary coin-price"
                      disabled={busy || !data.rank || data.balance < o.cost}
                      onClick={() => ask(o.code)}
                    >
                      {o.cost} BuildEx Coins
                    </GlassButton>
                  )}
                </section>
              );
            })}
          </div>
          <div className="shop-orbit" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </>
      )}
    </>
  );
}
