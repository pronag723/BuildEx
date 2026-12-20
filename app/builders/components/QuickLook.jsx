"use client";

import { lazy, Suspense, useState } from "react";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { Icon } from "../../../lib/icons";

const Viewer = lazy(() => import("./PortfolioViewer"));

export default function QuickLook(props) {
  const [open, setOpen] = useState(false);
  const t = useT();
  return (
    <>
      <button type="button" aria-haspopup="dialog" className="btn btn-ghost relative z-10 flex items-center justify-center gap-2 rounded-xl bg-raised px-3 py-2 text-sm"
        onClick={() => setOpen(true)}>
        <Icon name="eye" size={17} />{t("card.quickLook")}
      </button>
      {open && <Suspense fallback={null}><Viewer {...props} close={() => setOpen(false)} /></Suspense>}
    </>
  );
}
