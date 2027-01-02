"use client";


import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useT } from "../../lib/i18n/LanguageProvider";

export default function BuildersRedirect() {
  const router = useRouter();
  const t = useT();

  useEffect(() => {
    router.replace(`/${window.location.search}`);
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div
        className="h-6 w-6 rounded-full border-2 border-line/20 border-t-accent animate-spin"
        role="status"
        aria-label={t("catalog.redirecting")}
      />
    </main>
  );
}
