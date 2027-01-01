import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useLanguage } from "../../../../lib/i18n/LanguageProvider";
import { getSupabaseClient } from "../../../../lib/supabase/client";
import { GlassButton } from "../../../../lib/ui/GlassAction";

export default function ListingVisibility({builder, hasWorks, onChange}) {
  const ru = useLanguage().lang === "ru";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const hidden = builder.availability_status === "busy" || builder.is_available === false;
  const Icon = hidden ? Eye : EyeOff;
  async function toggle(){
    setBusy(true);
    setError("");
    try {
      const {data,error} = await getSupabaseClient().rpc("set_my_catalog_visibility",{p_visible:hidden});
      if(error || data !== hidden) throw error || new Error();
      onChange(prev=>({...prev,is_available:data,availability_status:data?"available":"busy"}));
    } catch (e) {
      setError(e?.message?.includes("incomplete_listing")
        ? (ru?"Завершите профиль и добавьте работу с фото.":"Complete your profile and add a build with a photo.")
        : (ru?"Не удалось изменить видимость. Попробуйте позже.":"Could not update visibility. Try again later."));
    } finally { setBusy(false); }
  }
  if(builder.is_hidden) return null;
  return <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/15 bg-line/[.035] p-4">
    <div>
      <h2 className="text-sm font-semibold">{ru?"Профиль в каталоге":"Catalog profile"}</h2>
      <p className="text-xs text-ink-2" role="status">{hidden
        ? (ru?"Скрыт из каталога. Прямая ссылка работает.":"Hidden from listings. Direct links still work.")
        : hasWorks ? (ru?"Показ в каталоге включён.":"Catalog listing enabled.") : (ru?"Для показа нужна работа с фото.":"A build with a photo is required.")}</p>
      {hidden && !hasWorks && <p className="text-xs">{ru?"Для показа добавьте работу с фото.":"Add a build with a photo to publish."}</p>}
      {error && <p role="alert" className="text-xs text-red-400">{error}</p>}
    </div>
    <GlassButton type="button" className="btn btn-secondary btn-sm" disabled={busy || (hidden && !hasWorks)} onClick={toggle}>
      <Icon size={16}/>{busy?"…":hidden?(ru?"Открыть профиль":"Show profile"):(ru?"Скрыть профиль":"Hide profile")}
    </GlassButton>
  </section>;
}
