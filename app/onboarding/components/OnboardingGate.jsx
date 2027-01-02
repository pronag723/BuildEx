"use client";

import LatticeLoader from "../../components/LatticeLoader";
import { GlassAnchor, GlassButton } from "../../../lib/ui/GlassAction";


import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { useAuth } from "../../../lib/auth/AuthContext";
import { ensureProfile } from "../../../lib/auth/profile";
import { fetchOnboardingState } from "../../../lib/onboarding/api";
import { resolveNextStep, STEP_ORDER } from "../../../lib/onboarding/state";
import { withBase } from "../../home/utils";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { translate } from "../../../lib/i18n/translate.mjs";

export default function OnboardingGate({ expectedStep, children, allowFutureSteps = true }) {
  const router = useRouter();
  const { status, user, configured, profile: authProfile, profileLoaded } = useAuth();
  const t = useT();
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  const [phase, setPhase] = useState("loading");

  useEffect(() => {
    if (status !== "loading") return undefined;
    const t = setTimeout(() => {
      // eslint-disable-next-line no-console
      console.error(
        "[onboarding-gate] auth status stuck on 'loading' - the initial session " +
          "lookup never resolved."
      );
      setError(translate("onboarding.gate.sessionStuck"));
      setPhase("error");
    }, 8000);
    return () => clearTimeout(t);
  }, [status]);

  useEffect(() => {
    if (!configured) {
      setPhase("unconfigured");
      return;
    }
    if (status === "loading") return;
    if (status === "unauthenticated") {
      router.replace(`/login?redirect=${encodeURIComponent(expectedStep)}`);
      return;
    }

    let cancelled = false;
    const watchdog = setTimeout(() => {
      if (cancelled) return;
      // eslint-disable-next-line no-console
      console.error(
        "[onboarding-gate] profile load timed out - Supabase queries never returned. " +
          "Verify the migrations in supabase/migrations/ have been applied."
      );
      setError(translate("onboarding.gate.timeout"));
      setPhase("error");
    }, 25000);

    async function load() {
      const supabase = getSupabaseClient();
      if (!supabase || !user?.id) {
        if (!cancelled) {
          setError(translate("onboarding.gate.unreachable"));
          setPhase("error");
        }
        return;
      }
      if (!(profileLoaded && authProfile)) {
        await Promise.race([
          ensureProfile(supabase, user),
          new Promise((resolve) => setTimeout(resolve, 8000)),
        ]);
      }

      let result = await fetchOnboardingState(supabase, user.id);
      clearTimeout(watchdog);
      if (cancelled) return;
      if (result.error) {
        if (authProfile) {
          // eslint-disable-next-line no-console
          console.warn(
            "[onboarding-gate] fetchOnboardingState failed; using cached profile:",
            { ...result.error }
          );
          result = {
            profile: authProfile,
            builderProfile: null,
            portfolioCount: 0,
            error: null,
          };
        } else {
          // eslint-disable-next-line no-console
          console.error("[onboarding-gate] fetchOnboardingState error:", {
            ...result.error,
          });
          const code = result.error.code ? ` (${result.error.code})` : "";
          const hint = /column .* does not exist|relation .* does not exist/i.test(
            result.error.message || ""
          )
            ? translate("onboarding.gate.migrationsHint")
            : "";
          setError(
            (result.error.message || translate("onboarding.gate.loadFailed")) + code + hint
          );
          setPhase("error");
          return;
        }
      }
      setState(result);

      const target = resolveNextStep(
        result.profile,
        result.builderProfile,
        result.portfolioCount
      );

      if (!target) {
        router.replace("/account");
        return;
      }

      const intentionalRevisit =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).has("revisit");

      if (target !== expectedStep) {
        const expectedIdx = STEP_ORDER.indexOf(expectedStep);
        const targetIdx = STEP_ORDER.indexOf(target);
        const forwardRoute = allowFutureSteps && !intentionalRevisit;
        if (forwardRoute || targetIdx < expectedIdx) {
          router.replace(target);
          return;
        }
      }

      setPhase("ready");
    }
    load();
    return () => {
      cancelled = true;
      clearTimeout(watchdog);
    };
  }, [status, user?.id, configured, router, expectedStep, allowFutureSteps, profileLoaded, authProfile]);

  if (phase === "unconfigured") {
    return (
      <div className="card p-6 text-center sm:p-8">
        <h1 className="text-lg font-semibold">{t("auth.callback.notConfiguredTitle")}</h1>
        <p className="mt-2 text-sm text-ink-2">
          {t.rich("onboarding.gate.notConfiguredBody", {
            file: <code className="text-ink">.env.local</code>,
          })}
        </p>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="card p-6 text-center sm:p-8">
        <h1 className="text-lg font-semibold">{t("onboarding.gate.errorTitle")}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">{error}</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <GlassAnchor href={withBase("/account")} className="btn btn-primary">
            {t("onboarding.gate.backToAccount")}
          </GlassAnchor>
          <GlassButton
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-secondary"
          >
            {t("common.tryAgain")}
          </GlassButton>
        </div>
      </div>
    );
  }

  if (phase !== "ready" || !state) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <LatticeLoader />
        <p className="mt-4 text-sm text-ink-3">{t("onboarding.gate.loading")}</p>
      </div>
    );
  }

  return children(state);
}
