"use client";

import { useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { getSupabaseClient } from "../supabase/client";


const builders = new Set();
const pending = new Map();

function lookup(userId) {
  if (!pending.has(userId)) {
    const supabase = getSupabaseClient();
    const request = supabase
      ? supabase
          .from("builder_profiles")
          .select("id")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data, error }) => (error ? null : Boolean(data)))
          .catch(() => null)
      : Promise.resolve(null);
    pending.set(
      userId,
      request.then((isBuilder) => {
        pending.delete(userId);
        if (isBuilder) builders.add(userId);
        return isBuilder;
      })
    );
  }
  return pending.get(userId);
}

export function useIsBuilder() {
  const { status, user } = useAuth();
  const userId = status === "authenticated" ? user?.id ?? null : null;
  const [answer, setAnswer] = useState({ userId: null, isBuilder: null });

  useEffect(() => {
    if (!userId || builders.has(userId)) return undefined;
    let cancelled = false;
    lookup(userId).then((isBuilder) => {
      if (!cancelled) setAnswer({ userId, isBuilder });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (status === "loading") return null;
  if (status !== "authenticated") return false;
  if (!userId) return null;
  if (builders.has(userId)) return true;
  return answer.userId === userId ? answer.isBuilder : null;
}
