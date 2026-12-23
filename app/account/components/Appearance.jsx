"use client";

import { useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { GlassButton } from "../../../lib/ui/GlassAction";
import BrandName from "../../components/BrandName";
import { defaults, paletteFor } from "../../components/SitePalette";

export default function Appearance() {
  const { user } = useAuth();
  const t = useT();
  const ru = t.lang === "ru";
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState("");
  const busy = status === "saving";
  const colors = draft ?? paletteFor(user);
  const labels = {
    ex: ru ? "Логотип «ex»" : "Logo “ex”",
    version: ru ? "Версия v1.2" : "Version v1.2",
    trail: ru ? "Линии на главной" : "Home page trails",
  };

  function update(next) {
    setStatus("");
    setDraft(next);
  }

  async function save() {
    setStatus("saving");
    try {
      const { error } = await getSupabaseClient().auth.updateUser({ data: { site_palette: colors } });
      if (error) throw error;
      setDraft(null);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{ru ? "Цвета BuildEx" : "BuildEx colors"}</h2>
      <p className="mt-1 text-sm text-ink-2">{ru ? "Эти цвета видны только тебе. Нажми на кружок, чтобы выбрать оттенок." : "Only you see these colors. Select a swatch to change it."}</p>
      <div className="relative my-5 flex h-32 items-center overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0c] px-5 text-2xl font-bold lowercase text-white sm:px-8 sm:text-4xl"
        style={{ "--bx-ex": colors.ex, "--bx-version": colors.version }}>
        <span className="font-mark"><BrandName /></span>
        <svg aria-hidden="true" className="absolute right-0 h-full w-[42%]" viewBox="0 0 300 130" preserveAspectRatio="none" fill="none" stroke={colors.trail}>
          {[0,1,2,3,4].map(i => <path key={i} d={`M${12+i*44} 145 Q${30+i*39} 56 330 ${24+i*6}`} strokeWidth="2" style={{filter:"drop-shadow(0 0 4px "+colors.trail+")"}} />)}
        </svg>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(labels).map(([key,label]) => (
          <label key={key} className="flex items-center gap-3 rounded-2xl border border-line/15 p-3 cursor-pointer hover:bg-line/5">
            <span className="relative size-9 shrink-0 rounded-full border border-white/30 shadow-inner focus-within:ring-2 ring-current" style={{backgroundColor: colors[key]}}>
              <input type="color" aria-label={label} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" disabled={busy}
                value={colors[key]} onChange={e => update({...colors, [key]:e.target.value})} />
            </span>
            <span className="text-sm">{label}<span className="block font-mono text-xs uppercase text-ink-3">{colors[key]}</span></span>
          </label>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <GlassButton className="btn btn-primary" disabled={busy || !draft} onClick={save}>{busy ? "…" : ru ? "Сохранить" : "Save"}</GlassButton>
        <GlassButton className="btn btn-secondary" disabled={busy} onClick={() => update(defaults)}>{ru ? "Сбросить цвета" : "Reset colors"}</GlassButton>
        <span role="status" className="text-sm text-ink-2">{status === "error" || status === "saved" ? t("account.colors." + status) : ""}</span>
      </div>
    </section>
  );
}
