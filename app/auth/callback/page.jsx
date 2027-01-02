"use client";

import LatticeLoader from "../../components/LatticeLoader";
import { GlassAnchor } from "../../../lib/ui/GlassAction";



import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../lib/auth/AuthContext";
import { resolvePostLoginPath } from "../../../lib/auth/redirects";
import { withBase } from "../../home/utils";
import { useT } from "../../../lib/i18n/LanguageProvider";

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<Waiting />}>
      <AuthCallbackInner />
    </Suspense>
  );
}

function readTarget(profile) {
  if (typeof window === "undefined") return "/";
  const params = new URLSearchParams(window.location.search);
  return resolvePostLoginPath(profile, params.get("redirect"));
}

function readOAuthError() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const errKey = params.get("error");
  const errDesc = params.get("error_description");
  if (!errKey && !errDesc) return null;
  const qs = new URLSearchParams();
  if (errDesc) qs.set("error_description", errDesc);
  if (errKey) qs.set("error", errKey);
  return `/login?${qs.toString()}`;
}

function AuthCallbackInner() {
  const router = useRouter();
  const { status, configured, profile } = useAuth();
  const t = useT();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const errorRedirect = readOAuthError();
    if (errorRedirect) {
      router.replace(errorRedirect);
      return;
    }
    if (!configured) return;
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }
    router.replace(readTarget(profile));
  }, [status, configured, profile, router]);

  useEffect(() => {
    const t = setTimeout(() => setStuck(true), 20000);
    return () => clearTimeout(t);
  }, []);

  if (!configured) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 text-center">
        <div className="card max-w-md p-8">
          <h1 className="text-lg font-semibold">{t("auth.callback.notConfiguredTitle")}</h1>
          <p className="mt-2 text-sm text-ink-2">
            {t.rich("auth.callback.notConfiguredBody", {
              file: <code className="text-ink">.env.local</code>,
            })}
          </p>
        </div>
      </main>
    );
  }

  if (stuck && status !== "authenticated") {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 text-center">
        <div className="card max-w-md p-8">
          <h1 className="text-lg font-semibold">{t("auth.callback.stuckTitle")}</h1>
          <p className="mt-2 text-sm text-ink-2">
            {t("auth.callback.stuckBody")}
          </p>
          <GlassAnchor href={withBase("/login")} className="btn btn-primary mt-6">
            {t("auth.callback.backToLogin")}
          </GlassAnchor>
        </div>
      </main>
    );
  }

  return <Waiting />;
}

function Waiting() {
  const t = useT();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center">
      <LatticeLoader />
      <p className="mt-4 text-sm text-ink-3">{t("auth.callback.signingIn")}</p>
    </main>
  );
}
