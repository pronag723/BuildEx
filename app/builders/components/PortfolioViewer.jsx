"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useScrollLock } from "../../../lib/useScrollLock";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { Icon } from "../../../lib/icons";
import { fetchWorks } from "../../../lib/works/api";
import { publicAsset } from "../../home/utils";
import CircularCarousel from "./CircularCarousel";
import "./PortfolioViewer.css";

const size = 12;

function Modal({ label, close, children, full = false, onKeyDown }) {
  const ref = useRef(null);
  const t = useT();
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={label} className={full ? "portfolio-view full" : "portfolio-view"}
      onKeyDown={onKeyDown} onCancel={e => { e.preventDefault(); e.stopPropagation(); close(); }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div>
        <header><strong>{label}</strong>
          <button type="button" aria-label={t("common.close")} onClick={close}><Icon name="close" size={20} /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Screenshot({ item, close }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const t = useT();
  const count = item.photos.length;
  function move(delta) {
    setIndex(i => (i + delta + count) % count);
    setZoom(false);
  }
  return (
    <Modal full label={item.title} close={close} onKeyDown={e => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      }
    }}>
      <div className="pv-scroll" key={index}>
        <button type="button" aria-pressed={zoom} aria-label={t("card.expand")}
          className={zoom ? "pv-image zoom" : "pv-image"} onClick={() => setZoom(!zoom)}>
          <img src={item.photos[index]} alt={item.title} />
        </button>
      </div>
      {count > 1 && <footer>
        <button type="button" aria-label={t("card.showImage", {n: (index + count - 1) % count + 1})} onClick={() => move(-1)}><Icon name="chevronLeft" /></button>
        <span aria-live="polite">{index + 1} / {count}</span>
        <button type="button" aria-label={t("card.showImage", {n: (index + 1) % count + 1})} onClick={() => move(1)}><Icon name="chevronRight" /></button>
      </footer>}
    </Modal>
  );
}

export default function PortfolioViewer({ builder, works, total = works.length, close }) {
  useScrollLock();
  const t = useT();
  const [page, setPage] = useState(0);
  const [batch, setBatch] = useState(works.slice(0, size));
  const [selected, select] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(null);
  async function change(next) {
    const from = next * size;
    setLoading(true);
    setFailed(null);
    try {
      const rows = works.length >= Math.min(total, from + size)
        ? works.slice(from, from + size)
        : (await fetchWorks(builder.id, { from, to: from + size - 1 })).works;
      if (!rows.length) throw new Error("Empty page");
      setBatch(rows);
      setPage(next);
    } catch {
      setFailed(next);
    } finally {
      setLoading(false);
    }
  }
  const items = useMemo(() => batch.map(work => {
    const photos = (work.images || work.photos.map(photo => photo.url)).filter(Boolean).map(publicAsset);
    const title = work.title || builder.display_name || builder.username;
    return { src: photos[0], photos, title, alt: work.photos?.[0]?.alt || title, subtitle: "@" + builder.username };
  }).filter(item => item.src), [batch, builder]);
  return createPortal(
    <Modal label={t("card.quickLook") + " · @" + builder.username} close={close}>
      <div className="pv-stage">
        {items.length >= 3 ? (
          <CircularCarousel key={page} items={items} carouselLabel={t("card.portfolioImages")}
            preset="cylinder" intro="rise" cardWidth={288} aspectRatio={1} speed={14}
            autoplay={selected ? "off" : "drift"} captions fadeColor="#030303" onItemClick={select} />
        ) : items.map(item => (
          <button key={item.src} type="button" className="pv-single" onClick={() => select(item)}>
            <img src={item.src} alt={item.alt} /><span>{item.title}</span>
          </button>
        ))}
      </div>
      <p>{t("card.hint")}</p>
      {total > size && <footer aria-busy={loading}>
        {page > 0 && <button type="button" disabled={loading} onClick={() => change(page - 1)}>{t("card.prev")}</button>}
        <span>{page + 1} / {Math.ceil(total / size)}</span>
        {(page + 1) * size < total && <button type="button" disabled={loading} onClick={() => change(page + 1)}>{t("card.more")}</button>}
        {failed !== null && <button type="button" onClick={() => change(failed)}>{t("card.retry")}</button>}
      </footer>}
      {selected && <Screenshot item={selected} close={() => select(null)} />}
    </Modal>, document.body);
}
