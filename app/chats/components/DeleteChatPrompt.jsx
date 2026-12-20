"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useT } from "../../../lib/i18n/LanguageProvider";
import { useScrollLock } from "../../../lib/useScrollLock";

export default function DeleteChatPrompt({ chat, close, confirm, busy }) {
  const ref = useRef(null);
  const t = useT();
  useScrollLock();
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  const name = chat.other_username ? "@" + chat.other_username : chat.other_display_name || t("common.member");
  return createPortal(
    <dialog ref={ref} className="delete-chat" aria-labelledby="delete-chat-question"
      onCancel={e => { e.preventDefault(); if (!busy) close(); }}
      onClick={e => { if (!busy && e.target === e.currentTarget) close(); }}>
      <div className="p-5">
        <h2 id="delete-chat-question" className="break-words text-base font-semibold">{t("chat.confirmDelete", { name })}</h2>
        <p className="mt-2 text-sm text-ink-2">{t("chat.onlyMe")}</p>
        <div className="mt-5 flex gap-3">
          <button type="button" className="flex-1 rounded-xl bg-raised py-3" disabled={busy} onClick={close}>{t("common.cancel")}</button>
          <button type="button" className="flex-1 rounded-xl bg-red-700 py-3 font-medium text-white hover:bg-red-800" disabled={busy} onClick={confirm}>{t("chat.deleteChat")}</button>
        </div>
      </div>
    </dialog>, document.body);
}
