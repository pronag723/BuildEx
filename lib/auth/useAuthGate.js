"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";
import { buildLoginUrl } from "./redirects";
import { withBase } from "../../app/home/utils";

export function useAuthGate() {
  const { status } = useAuth();
  const router = useRouter();

  return useCallback(
    (action, opts = {}) => {
      if (status === "authenticated") {
        action?.();
        return;
      }
      const basePrefix = withBase("").replace(/\/$/, "");
      let here =
        opts.redirectTo ||
        (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/");
      if (basePrefix && here.startsWith(basePrefix)) {
        here = here.slice(basePrefix.length) || "/";
      }
      router.push(buildLoginUrl(here));
    },
    [status, router]
  );
}
