"use client";

import { useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { selectedWallpaper, wallpapers, wallpaperUrl } from "../../../lib/chat/wallpapers";
import { Icon } from "../../../lib/icons";

export default function ChatWallpaperSettings() {
  const t = useT();
  const { user } = useAuth();
  const [pending, setPending] = useState(null);
  const [status, setStatus] = useState("");
  const current = selectedWallpaper(user);
  async function choose(id) {
    if (pending || current === id || !user) return;
    setPending(id);
    setStatus("saving");
    try {
      const { error } = await getSupabaseClient().auth.updateUser({ data: { chat_wallpaper: id } });
      if (error) throw error;
      setStatus("saved");
    } catch {
      setStatus("error");
    } finally {
      setPending(null);
    }
  }
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="wall-title">
      <h2 id="wall-title" className="text-lg font-semibold">{t("account.wall.title")}</h2>
      <p className="mt-1 text-sm text-ink-2" role="status">{t("account.wall." + (status || "hint"))}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-busy={!!pending}>
        {wallpapers.map(id => {
          const active = (pending || current) === id;
          return (
            <button type="button" key={id} disabled={!!pending} aria-pressed={active}
              onClick={() => choose(id)} className="group min-w-0 text-left">
              <span className={`relative block aspect-[4/5] overflow-hidden rounded-2xl border-2 transition-colors ${active ? "border-white" : "border-transparent group-hover:border-line/30"}`}>
                <img alt="" src={wallpaperUrl(id, "-thumb")} className="h-full w-full object-cover" />
                {active && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/65 text-white ring-1 ring-white/80">
                  {pending ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Icon name="check" size={16} />}
                </span>}
              </span>
              <span className="mt-2 block text-center text-sm font-medium">{t("account.wall." + id)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
