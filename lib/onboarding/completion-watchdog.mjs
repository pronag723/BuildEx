export const COMPLETION_RECOVERY_MS = 15000;

export async function runOnboardingCompletion(operation) {
  let recoveryTimer = null;

  if (typeof window !== "undefined") {
    recoveryTimer = window.setTimeout(() => {
      window.location.reload();
    }, COMPLETION_RECOVERY_MS);
  }

  try {
    return await operation();
  } finally {
    if (recoveryTimer !== null) window.clearTimeout(recoveryTimer);
  }
}
