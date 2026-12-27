"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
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

const offerTerms = {
  Premium: { cost: 3000, days: 15 },
  Partner: { cost: 5000, days: 30 },
};

export default function PointsShop() {
  const { lang } = useT();
  const ru = lang === "ru";
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [confirm, ask] = useState(null);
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
        showcase: "Покажи постройку на витрине",
        library: "Поделись файлом в библиотеке",
        guide: "Опубликуй гайд",
        question: "Задай вопрос сообществу",
        idea: "Предложи идею в «Предложке»",
        answers: "Ответь на 3 вопроса других авторов",
        helpful: "Получи отметки «Полезно» от 2 участников за ответы",
        likes: "Оцени 5 чужих работ в каталоге",
        favorites: "Добавь 3 билдеров в избранное",
        Boost: "Приоритет в рекомендуемых",
        Premium: "Серебряная рамка и значок Premium",
        Partner: "Золотая рамка и бейдж Partner без верификации",
      }
    : {
        publish: "Publish 3 builds",
        collection: "Publish 6 builds",
        review: "Receive a 4 or 5 star review",
        showcase: "Share a build in Showcase",
        library: "Share a file in the Library",
        guide: "Publish a guide",
        question: "Ask the community a question",
        idea: "Suggest an idea",
        answers: "Answer 3 questions from other members",
        helpful: "Get helpful votes on replies from 2 members",
        likes: "Like 5 builds by other members",
        favorites: "Add 3 builders to favorites",
        Boost: "Priority in recommended listings",
        Premium: "Silver frame and Premium badge",
        Partner: "Gold frame and Partner badge without verification",
      };
  // Older databases cannot verify or award these quests until migration 0131.
  const quests = [...(data?.quests ?? [])];
  for (const [code, goal, reward] of [["showcase",1,60],["library",1,80],["guide",1,80],["question",1,20],["idea",1,20],["answers",3,50],["helpful",2,70],["likes",5,25],["favorites",3,25]]) {
    if (!quests.some(q => q.code === code)) quests.push({code, goal, reward, pending: true});
  }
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
              <h1 className="font-semibold">BuildEx Coins</h1>
              <div className="flex items-center gap-3 text-4xl font-semibold">
                <Coins size={29} style={{ color: "#429aff" }} />
                {data.balance}
              </div>
              <p className="text-sm text-ink-2">
                {ru ? "Сезон" : "Season"} {data.season.slice(0, 4)} · Q
                {Math.ceil(Number(data.season.slice(5, 7)) / 3)} ·{" "}
                {ru ? "Новые задания с" : "New quests on"} {date(data.end)} UTC
              </p>
            </section>
          </SpotlightCard>
          <WinterPass data={data} busy={busy} run={run} ru={ru}>
          <section className="quest-panel mt-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">
                {ru ? "Сезонные задания" : "Season quests"}
              </h2>

            </div>
            <p className="text-sm text-ink-2">
              {ru
                ? "Учитываются действия за текущий сезон. Забери награды до конца сезона. Баланс BuildEx Coins сохранится."
                : "Activity counts for the current season. Claim rewards before the season ends. BuildEx Coins carries over."}
            </p>
            <div className="quest-rail" tabIndex={0}>
              {quests.map((q) => {
                const percent = Math.min(
                  100,
                  Math.floor(((q.progress ?? 0) * 100) / q.goal),
                );
                return (
                  <div
                    key={q.code}
                    className="shop-glass shop-tile rounded-2xl p-4 flex flex-wrap gap-3 items-center"
                  >
                    <div className="flex-1 min-w-[160px] text-sm">
                      {copy[q.code]} · {q.pending ? "—" : q.progress}/{q.goal}{" "}
                      <strong className="quest-percent">{q.pending ? (ru ? "Скоро" : "Coming soon") : percent + "%"}</strong>
                      <div className="mt-2 h-1.5 rounded-full bg-line/10 overflow-hidden">
                        <div
                          className="h-full quest-bar"
                          style={{ width: percent + "%" }}
                        />
                      </div>
                    </div>
                    <GlassButton
                      className="btn btn-primary coin-price btn-sm"
                      disabled={busy || q.pending || q.claimed || q.progress < q.goal}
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
          </WinterPass>
          {!data.rank && (
            <p>
              {ru
                ? "Для обмена нужен открытый профиль билдера."
                : "A public builder profile is required."}
            </p>
          )}
          <div className="shop-offers grid gap-3 md:grid-cols-3">
            {data.offers.map((offer) => {
              const o = { ...offer, ...offerTerms[offer.code] };
              const outdated = o.cost !== offer.cost || o.days !== offer.days;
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
                  ) : !outdated && confirm === o.code ? (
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
                      disabled={outdated || busy || !data.rank || data.balance < o.cost}
                      title={outdated ? (ru ? "Покупка станет доступна после обновления магазина" : "Available after the shop update") : undefined}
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
