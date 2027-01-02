"use client";

import { GlassButton } from "../../../lib/ui/GlassAction";


import { useState } from "react";
import { useAuth } from "../../../lib/auth/AuthContext";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { cancelOnboarding } from "../../../lib/onboarding/api";
import { withBase } from "../../home/utils";
import StepHeader from "./StepHeader";
import SiteHeader from "../../components/SiteHeader";
import ThemeToggle from "../../components/ThemeToggle";
import { useT } from "../../../lib/i18n/LanguageProvider";
import LanguageSwitcher from "../../../lib/i18n/LanguageSwitcher";

export default function OnboardingShell({
  currentStep,
  children,
  hideStepHeader = false,
  maxWidth = "max-w-2xl",
}) {
  const t = useT();
  const { user, profile, refresh } = useAuth();
  const [cancelling, setCancelling] = useState(false);

  async function handleCancel() {
    if (cancelling) return;
    const confirmed =
      typeof window !== "undefined" &&
      window.confirm(t("onboarding.shell.cancelConfirm"));
    if (!confirmed) return;

    setCancelling(true);
    const supabase = getSupabaseClient();
    if (supabase && user?.id) {
      await cancelOnboarding(supabase, user.id, profile?.role || null);
    }
    refresh?.();
    if (typeof window !== "undefined") {
      window.location.href = withBase("/account");
    }
  }

  const actions = (
    <>
      <LanguageSwitcher />
      <ThemeToggle />
      <GlassButton
        type="button"
        onClick={handleCancel}
        disabled={cancelling}
        className="btn btn-ghost btn-sm"
      >
        {cancelling ? t("onboarding.shell.cancelling") : t("common.cancel")}
      </GlassButton>
    </>
  );

  return (
    <div className="min-h-[100dvh]">
      <SiteHeader actions={actions} />
      <main className="flex flex-col items-center px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <div className={`w-full ${maxWidth}`}>
          {!hideStepHeader && <StepHeader currentStep={currentStep} />}
          {children}
        </div>
      </main>
    </div>
  );
}
