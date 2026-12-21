"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { useAuthGate } from "../../../lib/auth/useAuthGate";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { useScrollLock } from "../../../lib/useScrollLock";
import { fetchPriceTiers } from "../../../lib/works/api";
import { formatPrice, experienceYears } from "../../../lib/works/format.mjs";
import { experienceLabel } from "../profile/[username]/components/profileText";
import { publicAsset } from "../../home/utils";
import "./BuilderComparison.css";

function usePrice(id) {
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    setResult(null);
    fetchPriceTiers(id).then(({ tiers, error }) => {
      const rates = tiers.map(t => t.priceFromCents).filter(Number.isFinite);
      if (live) setResult({ id, error, amount: rates.length ? Math.min(...rates) : null });
    }).catch(() => { if (live) setResult({ id, error: true }); });
    return () => { live = false; };
  }, [id, attempt]);
  return result?.id === id ? { ...result, retry: () => retry(n => n + 1) } : null;
}

function frames(builder) {
  return builder.portfolio.flatMap(work =>
    (work.images?.length ? work.images : [work.thumbnail]).filter(Boolean)
      .map(src => ({ work, src: publicAsset(src) })));
}

export default function BuilderComparison({ first, second, builders, close }) {
  const t = useT();
  const label = key => t("catalog.compare." + key);
  const gate = useAuthGate();
  const router = useRouter();
  const { user } = useAuth();
  const modal = useRef(null);
  const [pair, setPair] = useState(() => [first, second || builders.find(b => b.id !== first.id)]);
  const [indexes, setIndexes] = useState([0, 0]);
  const [pick, setPick] = useState(null);
  const [zoom, setZoom] = useState(null);
  const prices = [usePrice(pair[0].id), usePrice(pair[1].id)];
  const galleries = pair.map(frames);
  const photos = galleries.map((list, i) => list[indexes[i]]);
  useScrollLock();
  useEffect(() => {
    const node = modal.current;
    node.showModal();
    return () => node.close();
  }, []);
  function move(i, step) {
    const count = galleries[i].length;
    setIndexes(old => old.map((n, k) => k === i ? (n + step + count) % count : n));
    setPick(null);
  }
  function change(i, id) {
    const builder = builders.find(b => b.id === id);
    if (!builder || builder.id === pair[1-i].id) return;
    setPair(pair.map((b,k) => i === k ? builder : b));
    setIndexes(indexes.map((n,k) => i === k ? 0 : n));
    setPick(null);
  }
  function contact(b) {
    const target = "/chats?to=" + encodeURIComponent(b.username);
    close();
    gate(() => router.push(target), { redirectTo: target });
  }
  function row(key, values, show, lower = false) {
    const ranked = values.every(Number.isFinite) && values[0] !== values[1];
    return <div className="bc-row">
      <strong>{label(key)}</strong>
      {values.map((v,i) => {
        const win = lower ? v < values[1-i] : v > values[1-i];
        const Mark = win ? Check : X;
        return <div key={i} className="bc-value" data-best={ranked ? win : undefined}>
          {ranked && <Mark size={17} aria-label={label(win ? "win" : "lose")} />}
          {show(v,i) ?? label("missing")}
        </div>;
      })}
    </div>;
  }
  function gallery(i, full = false) {
    const photo = photos[i];
    if (!photo) return <p>{t("card.portfolioSoon")}</p>;
    const count = galleries[i].length;
    return <div className="bc-photo">
      <button type="button" aria-label={full ? t("common.close") : label("enlarge")} onClick={() => setZoom(full ? null : i)}>
        <img src={photo.src} alt={photo.work.title} />
        {!full && <Maximize2 size={16} />}
      </button>
      {count > 1 && <>
        <button type="button" aria-label={label("previous")} onClick={() => move(i,-1)}><ChevronLeft size={18}/></button>
        <button type="button" aria-label={label("next")} onClick={() => move(i,1)}><ChevronRight size={18}/></button>
        <small>{indexes[i]+1} / {count}</small>
      </>}
    </div>;
  }
  const exit = () => zoom === null ? close() : setZoom(null);
  return (
    <dialog ref={modal} className="bc" aria-labelledby="bc-title"
      onCancel={e => { e.preventDefault(); exit(); }}
      onClick={e => { if (e.target === e.currentTarget) exit(); }}>
      <div className="bc-body">
        <header><h2 id="bc-title">{label("title")}</h2>
          <button type="button" aria-label={t("common.close")} onClick={exit}><X size={20}/></button>
        </header>
        {zoom !== null ? <div className="bc-full">{gallery(zoom,true)}</div> : <>
          <div className="bc-row bc-lead">
            <p>{label("hint")}</p>
            {pair.map((b,i) => <div key={i}>
              <select aria-label={label("pick")+" "+(i+1)} value={b.id} onChange={e => change(i,e.target.value)}>
                {builders.map(item => <option key={item.id} value={item.id} disabled={item.id === pair[1-i].id}>
                  {item.display_name} (@{item.username})
                </option>)}
              </select>
              {gallery(i)}
              <h3>{photos[i]?.work.title}</h3>
            </div>)}
          </div>
          {row("price",prices.map(p => p?.amount), (v,i) => !prices[i] ? "…" :
            prices[i].error ? <button type="button" onClick={prices[i].retry}>{label("retry")}</button> :
            v == null ? null : formatPrice(v,t.lang), true)}
          {row("years",pair.map(b => experienceYears(b.building_since)), (_,i) => experienceLabel(pair[i].building_since,t))}
          {row("days",photos.map(p => p?.work.durationDays), v => v == null ? null : t("profile.prices.days",{count:v,range:String(v)}),true)}
          {row("visual",pair.map((_,i) => pick === null ? null : Number(pick === i)), (_,i) =>
            <button type="button" disabled={!photos.every(Boolean)} aria-pressed={pick === i} onClick={() => setPick(pick === i ? null : i)}>
              {label(pick === i ? "chosen" : "prefer")}
            </button>)}
          <div className="bc-row bc-contact"><span/>
            {pair.map(b => <button key={b.id} className="btn btn-primary" type="button"
              disabled={user?.id === b.id} onClick={() => contact(b)}>
              {label(user?.id === b.id ? "self" : "write")}
            </button>)}
          </div>
        </>}
      </div>
    </dialog>
  );
}
