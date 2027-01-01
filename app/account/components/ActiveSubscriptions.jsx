"use client";

import {useEffect, useState} from "react";
import {getSupabaseClient} from "../../../lib/supabase/client";
import {useLanguage} from "../../../lib/i18n/LanguageProvider";
import {PerkBadges} from "../../../lib/ui/PerkArt";

export default function ActiveSubscriptions({offers}) {
  const ru = useLanguage().lang === "ru";
  const [saved, setSaved] = useState([]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (offers) return;
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const {data} = await getSupabaseClient().rpc("bp_shop", {p_action:null});
      if (active && data?.offers) {
        setSaved(data.offers);
        setNow(Date.now());
      }
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [offers]);

  const subscriptions = (offers ?? saved).filter(o =>
    ["Boost","Premium"].includes(o.code) && Date.parse(o.expires) > now
  );
  const expires = Math.min(...subscriptions.map(o => Date.parse(o.expires)));
  useEffect(() => {
    if (!Number.isFinite(expires)) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0,expires-Date.now())));
    return () => clearTimeout(timer);
  }, [expires,now]);

  if (!subscriptions.length) return null;
  return <section aria-live="polite" className="mt-4 space-y-2 border-t border-line/10 pt-4">
    <h3 className="text-sm font-semibold">{ru
      ? subscriptions.length === 1 ? "Активная подписка" : "Активные подписки"
      : subscriptions.length === 1 ? "Active subscription" : "Active subscriptions"}</h3>
    {subscriptions.map(o => <div key={o.code} className="flex flex-wrap items-center justify-between gap-2">
      <PerkBadges perks={[o.code]}/>
      <span className="text-xs text-ink-2">{ru?"Действует до ":"Active until "}
        <time dateTime={o.expires}>{new Date(o.expires).toLocaleString(ru?"ru-RU":"en-US",{dateStyle:"medium",timeStyle:"short"})}</time>
      </span>
    </div>)}
  </section>;
}
