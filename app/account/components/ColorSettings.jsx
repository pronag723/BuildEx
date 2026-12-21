"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { badges, Nameplate, cardStyle } from "../../../lib/ui/ProfileColors";

const defaults = { nickname: null, card: null, badge: null };
const palette = ["#ffffff", "#22d3ee", "#60a5fa", "#a78bfa", "#f472b6", "#fb923c", "#34d399"];

export default function ColorSettings() {
  const { user, profile } = useAuth();
  return user && <Editor key={user.id} id={user.id} name={profile?.display_name || profile?.username || "BuildEx"} />;
}

function Editor({ id, name }) {
  const t = useT();
  const label = key => t("account.colors." + key);
  const [values, setValues] = useState(null);
  const [status, setStatus] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setStatus("");
    getSupabaseClient().from("profile_colors").select("nickname,card,badge").eq("profile_id", id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setStatus("error");
        else setValues(data || defaults);
      });
    return () => { active = false; };
  }, [id, attempt]);

  function change(patch) {
    setValues(prev => ({ ...prev, ...patch }));
    setStatus("");
  }

  async function save() {
    setStatus("saving");
    try {
      const { error } = await getSupabaseClient().from("profile_colors").upsert({ profile_id: id, ...values });
      setStatus(error ? "error" : "saved");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{label("title")}</h2>
      <p className="mt-1 text-sm text-ink-2">{label("hint")}</p>
      {values && <fieldset disabled={status === "saving"} className="mt-4 min-w-0 space-y-5">
        <div className="flex min-h-24 items-center justify-center rounded-2xl border border-white/10 bg-black px-4 font-semibold text-white" style={cardStyle(values)}>
          <Nameplate colors={values}>{name}</Nameplate>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {["nickname", "card"].map(key => (
            <fieldset key={key}>
              <legend className="mb-2 text-sm font-medium">{label(key)}</legend>
              <div className="flex flex-wrap items-center gap-2">
                {palette.map(color => (
                  <button type="button" key={color} aria-label={color} aria-pressed={values[key] === color}
                    className="h-7 w-7 rounded-full border border-white/20 aria-pressed:ring-2 aria-pressed:ring-white aria-pressed:ring-offset-2 aria-pressed:ring-offset-black"
                    style={{ backgroundColor: color }} onClick={() => change({ [key]: color })} />
                ))}
                <input type="color" aria-label={label(key)} value={values[key] || "#ffffff"} className="h-8 w-9 cursor-pointer rounded bg-transparent"
                  onChange={event => change({ [key]: event.target.value })} />
                <button type="button" className="text-xs text-ink-2 underline" onClick={() => change({ [key]: null })}>{label("reset")}</button>
              </div>
            </fieldset>
          ))}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">{label("badge")}</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries({ none: null, ...badges }).map(([key, Badge]) => (
              <button type="button" key={key} aria-pressed={(values.badge || "none") === key}
                className="flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm aria-pressed:border-white/70 aria-pressed:bg-white/10"
                onClick={() => change({ badge: Badge ? key : null })}>
                {Badge && <Badge size={16} aria-hidden="true" />}{label(key)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary" onClick={save}>{label("save")}</button>
          <button type="button" className="btn btn-ghost" onClick={() => change(defaults)}>{label("reset")}</button>
        </div>
      </fieldset>}
      <div role="status" className="mt-2 text-sm">
        {status === "saved" && label("saved")}
        {status === "error" && <span className="text-danger">{label("error")} {!values && <button type="button" className="underline" onClick={() => setAttempt(n => n + 1)}>{label("retry")}</button>}</span>}
      </div>
    </section>
  );
}
