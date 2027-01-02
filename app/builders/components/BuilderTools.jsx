"use client";

import { useEffect, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChartNoAxesColumn } from "lucide-react";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { MySiteTime } from "../../../lib/traffic/ActivityClock";
import { useT } from "../../../lib/i18n/LanguageProvider";

export function useListingVisit(id, status, userId) {
  useEffect(() => {
    const db = getSupabaseClient();
    if (!db || !id || id === userId || !["authenticated", "unauthenticated"].includes(status)) return;
    let guest = null;
    if (!userId) {
      try {
        const key = "buildex:listing-guest";
        guest = localStorage.getItem(key) || crypto.randomUUID();
        localStorage.setItem(key, guest);
      } catch {
        guest = globalThis.crypto?.randomUUID?.();
      }
    }
    db.rpc("record_listing_visit", { p_builder: id, p_guest: guest }).then(() => {}, () => {});
  }, [id, status, userId]);
}

export function ListingStats() {
  const t = useT();
  const [stats, setStats] = useState(null);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const db = getSupabaseClient();
    if (!db) return;
    let active = true;
    db.rpc("my_listing_stats").then(({ data, error }) => {
      if (active) setStats(error ? false : data);
    });
    return () => { active = false; };
  }, [attempt]);
  return (
    <section className="mt-5 rounded-2xl border border-line/15 p-4">
      <h2 className="flex items-center gap-2 font-semibold"><ChartNoAxesColumn size={18} />{t("profile.tools.stats")}</h2>
      {stats === false &&
        <button type="button" className="mt-2 text-sm underline" onClick={() => retry(n => n + 1)}>{t("profile.tools.error")} · {t("profile.tools.retry")}</button>}
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {["today", "week", "month", "total"].map(key => (
            <div key={key} className="rounded-xl bg-line/[0.05] px-3 py-2">
              <dt className="text-xs text-ink-2">{t("profile.tools." + key)}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{stats?.[key]?.toLocaleString(t.lang) ?? "-"}</dd>
            </div>
          ))}
        </dl>
      <p className="mt-2 text-xs text-ink-3">{t("profile.tools.explanation")}</p>
      <MySiteTime />
    </section>
  );
}

const dateKey = date => date.toISOString().slice(0, 10);
const styles = {
  free: "bg-emerald-400/15 text-emerald-300",
  busy: "bg-red-400/15 text-red-300",
  unknown: "bg-line/[0.05] text-ink-2"
};

export function Calendar({ id, editable = false }) {
  const t = useT();
  const label = key => t("profile.tools." + key);
  const [open, setOpen] = useState(editable);
  const [offset, setOffset] = useState(0);
  const [marks, setMarks] = useState(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const now = new Date();
  const at = (day, shift = 0) => new Date(Date.UTC(now.getFullYear(), now.getMonth() + offset + shift, day));
  const first = dateKey(at(1));
  const last = dateKey(at(1, 1));
  const locale = t.lang === "ru" ? "ru-RU" : "en-US";
  const format = (date, opts) => date.toLocaleDateString(locale, { ...opts, timeZone: "UTC" });
  const db = getSupabaseClient();

  useEffect(() => {
    if (!open || !db) return;
    let active = true;
    setFailed(false);
    setMarks(null);
    db.from("builder_calendar").select("day,available").eq("builder_id", id)
      .gte("day", first).lt("day", last).then(({ data, error }) => {
        if (!active) return;
        if (error) setFailed(true);
        else setMarks(Object.fromEntries(data.map(row => [row.day, row.available])));
      });
    return () => { active = false; };
  }, [open, db, id, first, last, attempt]);

  async function toggle(day) {
    if (!editable || saving || !marks) return;
    const available = marks[day] === false ? null : marks[day] !== true;
    setSaving(true);
    try {
      const table = db.from("builder_calendar");
      const { error } = available === null
        ? await table.delete().eq("builder_id", id).eq("day", day)
        : await table.upsert({ builder_id: id, day, available });
      if (error) throw error;
      setMarks(prev => ({ ...prev, [day]: available }));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  if (!db) return null;
  return (
    <section className="my-4 rounded-2xl border border-line/15">
      <button type="button" disabled={saving} aria-expanded={open} className="flex w-full items-center gap-2 p-4 font-semibold"
        onClick={() => setOpen(v => !v)}>
        <CalendarDays size={18} />{label("calendar")}<ChevronDown size={18} className={open ? "ml-auto rotate-180" : "ml-auto"} />
      </button>
      {open && <div className="mx-auto max-w-lg px-3 pb-4" aria-busy={saving}>
        <div className="flex items-center justify-between">
          <button type="button" disabled={saving} aria-label={label("previous")} className="p-3" onClick={() => setOffset(n => n - 1)}><ChevronLeft size={17} /></button>
          <strong className="capitalize">{format(at(1), { month: "long", year: "numeric" })}</strong>
          <button type="button" disabled={saving} aria-label={label("next")} className="p-3" onClick={() => setOffset(n => n + 1)}><ChevronRight size={17} /></button>
        </div>
        {failed ? <button type="button" className="text-sm underline" onClick={() => retry(n => n + 1)}>{label("error")} · {label("retry")}</button> :
          !marks ? <p role="status">{label("loading")}</p> :
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {Array.from({ length: 7 }, (_, i) => <span className="py-2 text-xs text-ink-3" key={i}>{format(new Date(Date.UTC(2024, 0, 1 + i)), { weekday: "short" })}</span>)}
            {Array.from({ length: at(0, 1).getUTCDate() }, (_, i) => {
              const date = at(i + 1);
              const day = dateKey(date);
              const state = marks[day] == null ? "unknown" : marks[day] ? "free" : "busy";
              const title = format(date, { dateStyle: "long" }) + " · " + label(state);
              return <button key={day} type="button" disabled={!editable || saving} title={title} aria-label={title}
                style={i === 0 ? { gridColumnStart: (date.getUTCDay() + 6) % 7 + 1 } : undefined}
                className={"flex h-11 flex-col items-center justify-center rounded-xl " + styles[state]}
                onClick={() => toggle(day)}>
                {i + 1}<span className="h-3 text-xs leading-3">{state === "free" ? "✓" : state === "busy" ? "×" : ""}</span>
              </button>;
            })}
          </div>}
        <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
          {Object.keys(styles).map(key => <span key={key} className={"rounded-lg px-2 py-1 " + styles[key]}>{key === "free" ? "✓ " : key === "busy" ? "× " : ""}{label(key)}</span>)}
        </div>
        {editable && <p className="mt-3 text-center text-xs text-ink-2">{label("hint")}</p>}
      </div>}
    </section>
  );
}
