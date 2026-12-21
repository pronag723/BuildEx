"use client";

import { useCallback, useEffect, useState } from "react";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { PREVIEW_BUCKET, previewFileUrl, uploadPreview } from "../../../lib/preview/api";
import { PreviewComposer, Viewer3D } from "../../chats/components/Preview3D";

export default function ProfilePreview({ builderId, editable = false }) {
  const t = useT();
  const label = key => t("profile.model." + key);
  const [model, setModel] = useState(null);
  const [status, setStatus] = useState("loading");
  const [picker, setPicker] = useState(0);
  const [view, setView] = useState(false);
  const closeView = useCallback(() => setView(false), []);
  const db = getSupabaseClient();

  useEffect(() => {
    if (!db || !builderId || status !== "loading") return;
    let active = true;
    db.from("builder_previews").select("path,thumb,caption,size,blocks")
      .eq("builder_id", builderId).maybeSingle().then(({ data, error }) => {
        if (!active) return;
        setModel(data);
        setStatus(error ? "error" : "ready");
      });
    return () => { active = false; };
  }, [db, builderId, status]);

  async function cleanup(row) {
    if (!row?.path.startsWith(builderId + "/profile-")) return;
    await db.storage.from(PREVIEW_BUCKET).remove([row.path, row.thumb]).catch(() => {});
  }

  async function publish({ bytes, thumb, caption, meta }) {
    try {
      const upload = await uploadPreview(builderId, bytes, thumb, true);
      if (upload.error) return upload;
      const next = { builder_id: builderId, path: upload.path, thumb: upload.thumb,
        caption, size: meta.size, blocks: meta.blocks };
      const { error } = await db.from("builder_previews").upsert(next);
      if (error) {
        if (error.code) await cleanup(next);
        return { error };
      }
      setModel(next);
      await cleanup(model);
    } catch (error) {
      return { error };
    }
  }

  async function remove() {
    if (!window.confirm(label("confirm"))) return;
    setStatus("saving");
    const { error } = await db.from("builder_previews").delete()
      .eq("builder_id", builderId).eq("path", model.path).select("path").single();
    if (error) return setStatus("error");
    setModel(null);
    setStatus("ready");
    await cleanup(model);
  }

  if (!db || (!editable && !model) || status === "loading") return null;
  return (
    <section className="mb-5 rounded-3xl border border-white/10 bg-black/50 p-4 sm:p-5">
      <h3 className="text-base font-semibold">{label("title")}</h3>
      {model && <>
        <button type="button" className="group relative mt-3 block w-full overflow-hidden rounded-2xl bg-black" onClick={() => setView(true)}>
          <img src={previewFileUrl(model.thumb)} alt={model.caption} className="h-56 w-full object-contain transition-transform group-hover:scale-105 sm:h-80" />
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/30 bg-black/50 px-5 py-2 text-sm text-white backdrop-blur-xl">{label("open")}</span>
        </button>
        <p className="mt-3 break-words text-sm">{model.caption} <span className="text-ink-3">{model.size.join(" × ")}</span></p>
        <p className="mt-1 text-xs text-ink-3">{label("hint")}</p>
      </>}
      {editable && (status === "error" ?
        <p role="alert">{label("error")} <button type="button" className="underline" onClick={() => setStatus("loading")}>{label("retry")}</button></p> :
        <>
          <p className="mt-2 text-xs leading-relaxed text-ink-3">{label("formats")}<br />{label("privacy")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" disabled={status !== "ready"} onClick={() => setPicker(n => n + 1)}>{label(model ? "replace" : "add")}</button>
            {model && <button type="button" className="btn btn-ghost text-danger" disabled={status !== "ready"} onClick={remove}>{label("remove")}</button>}
          </div>
          {picker > 0 && <PreviewComposer key={picker} profile open onClose={() => setPicker(0)} onSend={publish} />}
        </>)}
      {view && model && <Viewer3D meta={model} onClose={closeView} />}
    </section>
  );
}
