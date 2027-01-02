import { withBase } from "../../app/home/utils";
import { STEPS } from "./state";

export {
  COMPLETION_RECOVERY_MS,
  runOnboardingCompletion,
} from "./completion-watchdog.mjs";

export function navigateAfterOnboarding({ router, updateProfile } = {}) {
  updateProfile?.({ onboarding_completed_at: new Date().toISOString() });

  if (typeof window !== "undefined") {
    window.location.replace(withBase(STEPS.complete));
    return;
  }

  router?.replace(STEPS.complete);
}
