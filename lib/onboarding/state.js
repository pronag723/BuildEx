
import { HANDLE_REGEX } from "./constants";

export const STEPS = {
  builderIdentity:  "/onboarding/builder/identity",
  builderPortfolio: "/onboarding/builder/portfolio",
  complete:         "/onboarding/complete",
};

export const BUILDER_ONBOARDING_START = STEPS.builderIdentity;

function hasValidHandle(p) {
  return Boolean(p?.username) && HANDLE_REGEX.test(String(p.username).toLowerCase());
}

function hasValidDisplayName(p) {
  return Boolean(p?.display_name) && String(p.display_name).trim().length >= 2;
}

export function resolveNextStep(profile, builderProfile, portfolioCount = 0) {
  if (!profile) return STEPS.builderIdentity;

  if (
    !builderProfile ||
    !hasValidDisplayName(profile) ||
    !hasValidHandle(profile)
  ) {
    return STEPS.builderIdentity;
  }

  if (profile.onboarding_completed_at && portfolioCount > 0) return null;

  if (portfolioCount === 0) return STEPS.builderPortfolio;

  return STEPS.complete;
}

export const STEP_ORDER = [
  STEPS.builderIdentity,
  STEPS.builderPortfolio,
  STEPS.complete,
];

export function builderSteps() {
  return [
    { path: STEPS.builderIdentity,  key: "profile",   label: "Profile" },
    { path: STEPS.builderPortfolio, key: "portfolio", label: "Portfolio" },
  ];
}
