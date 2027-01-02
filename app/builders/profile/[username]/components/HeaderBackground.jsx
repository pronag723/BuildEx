"use client";

import {useProfileVideo} from "../../../../../lib/ui/CatalogVideo";
import { useEffect } from "react";
import { headerColorStyle, headerBgOverlay, hasHeaderBg } from "../../../../../lib/profile/headerBg.mjs";
import { rewriteStorageUrl } from "../../../../../lib/supabase/storageUrl";
import { announceScene } from "../../../../components/SiteHeader";

export const PROFILE_SCENE_ID = "profile-scene";

export default function HeaderBackground({ id, bg, className = "" }) {
  const video=useProfileVideo(id);
  const shown = !!video || hasHeaderBg(bg);

  useEffect(() => {
    const id = setTimeout(announceScene, 0);
    return () => {
      clearTimeout(id);
      setTimeout(announceScene, 0);
    };
  }, [shown]);

  if (!shown) return null;
  return (
    <div
      id={PROFILE_SCENE_ID}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-[calc(-1*var(--header-h))] h-[calc(620px+var(--header-h))] overflow-hidden lg:h-[calc(460px+var(--header-h))] ${className}`}
    >
      {video ? <video key={video} src={video} muted autoPlay loop playsInline aria-hidden="true" className="absolute inset-0 h-full w-full object-cover"/> : bg.kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={rewriteStorageUrl(bg.imageUrl)} alt="" className="absolute inset-0 h-full w-full object-cover" decoding="async" />
      ) : (
        <div className="absolute inset-0" style={headerColorStyle(bg.color)} />
      )}
      <div className="absolute inset-0" style={{ background: headerBgOverlay(bg?.dim ?? 45) }} />
    </div>
  );
}
