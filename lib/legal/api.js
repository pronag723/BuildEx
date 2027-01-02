"use client";


import { getSupabaseClient } from "../supabase/client";
import {
  ACCOUNT_ACCEPTANCE_STORAGE_KEY,
  LEGAL_VERSIONS
} from "./constants";

export function stageAccountAcceptance() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    ACCOUNT_ACCEPTANCE_STORAGE_KEY,
    JSON.stringify({ versions: { terms: LEGAL_VERSIONS.terms, privacy: LEGAL_VERSIONS.privacy }, acceptedAt: new Date().toISOString() })
  );
}

export async function flushPendingAccountAcceptance() {
  if (typeof window === "undefined") return { error: null };
  const raw = window.localStorage.getItem(ACCOUNT_ACCEPTANCE_STORAGE_KEY);
  if (!raw) return { error: null };
  const supabase = getSupabaseClient();
  if (!supabase) return { error: new Error("Legal acceptance service is unavailable.") };

  let pending;
  try {
    pending = JSON.parse(raw);
  } catch {
    window.localStorage.removeItem(ACCOUNT_ACCEPTANCE_STORAGE_KEY);
    return { error: new Error("The saved legal acceptance was invalid.") };
  }

  for (const [documentType, documentVersion] of Object.entries(pending.versions || {})) {
    const { error } = await supabase.rpc("record_legal_acceptance", {
      p_document_type: documentType,
      p_document_version: documentVersion,
      p_context: "account_creation"
    });
    if (error) return { error };
  }
  window.localStorage.removeItem(ACCOUNT_ACCEPTANCE_STORAGE_KEY);
  return { error: null };
}
