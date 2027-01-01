"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {

  Zap,
  Crown,
} from "lucide-react";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { GlassButton } from "../../../lib/ui/GlassAction";
import LatticeLoader from "../../components/LatticeLoader";

import WinterPass from "./WinterPass";
import PassQuests from "./PassQuests";
import PerkArt,{PerkBadges} from "../../../lib/ui/PerkArt";
import ActiveSubscriptions from "./ActiveSubscriptions";
import Comparison from "./Comparison";
import "./PointsShop.css";
const icons = { Boost: Zap, Premium: Crown };

const offerTerms = {
  Premium: { cost: 3000, days: 15 },
};

export default function PointsShop({previewData=null,advance,onPreviewBuy}) {
  const { lang } = useT();
  const ru = lang === "ru";
  const [liveData, setData] = useState(null);
  const data=previewData || liveData;
  const [busy, setBusy] = useState(!previewData);
  const [error, setError] = useState(false);
  const [confirm, ask] = useState(null);
  const lock = useRef(false);
  const run = useCallback(async (action = null) => {
    if(previewData){
      onPreviewBuy?.(action);
      ask(null);
      return false;
    }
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
  }, [previewData,onPreviewBuy]);
  useEffect(() => {
    if (!previewData) run();
  }, [run,previewData]);
  useEffect(()=>{
    if(previewData || !data?.resetAt) return;
    const refresh=()=>{if(!document.hidden) run()};
    const timer=setTimeout(refresh,Math.max(5000,Date.parse(data.resetAt)-Date.now()+1000));
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",refresh)};
  },[data,previewData,run]);
  const date = (value) =>
    new Date(value).toLocaleDateString(lang, { timeZone: "UTC" });
  const copy = ru
    ? {
        Boost: "Приоритет, бейдж и фон с молниями",
        Premium: "Приоритет, серебряная рамка, бейдж и фон с короной",
      }
    : {
        Boost: "Priority, badge and lightning background",
        Premium: "Priority, silver frame, badge and crown background",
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
          <WinterPass preview={!!previewData} data={data} busy={busy} run={run} ru={ru}>
          <PassQuests data={data} ru={ru} advance={advance}/>
          </WinterPass>
          {!data.rank && (
            <p>
              {ru
                ? "Для обмена нужен открытый профиль билдера."
                : "A public builder profile is required."}
            </p>
          )}
          <section className="shop-offers">
            <h2 className="pass-glass-label mb-4">{ru?"Дополнительные привилегии":"Extra perks"}</h2>
            <div className="mb-4 px-2"><ActiveSubscriptions offers={data.offers}/></div>
            <div className="grid gap-5 lg:grid-cols-[minmax(240px,30%)_1fr]">
            <div className="grid gap-3">
            {data.offers.filter(o=>Object.hasOwn(icons,o.code)).sort((a,b)=>Object.keys(icons).indexOf(a.code)-Object.keys(icons).indexOf(b.code)).map((offer) => {
              const o = { ...offer, ...offerTerms[offer.code] };
              const outdated = o.cost !== offer.cost || o.days !== offer.days;
              const Icon = icons[o.code];
              return (
                <section
                  key={o.code}
                  className="perk-offer shop-glass shop-tile rounded-2xl flex flex-col gap-3 p-4"
                >
                  <PerkArt code={o.code}/>
                  <Icon size={22} />
                  <h3 className="font-semibold">
                    {o.code} · {o.days} {ru ? "дн." : "days"}
                  </h3>
                  <p className="flex-1 text-sm text-ink-2">{copy[o.code]}</p>
                  {o.expires ? (
                    <span className="flex items-center gap-2 text-sm"><PerkBadges perks={[o.code]}/>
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
          <Comparison ru={ru} offers={data.offers.map(o=>({...o,...offerTerms[o.code]}))}/>
          </div></section>
        </>
      )}
    </>
  );
}
