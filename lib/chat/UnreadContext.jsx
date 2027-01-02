"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "../auth/AuthContext";
import { listConversations, subscribeToInbox } from "./api";

const UnreadContext = createContext({
  unreadTotal: 0,
  hasUnread: false,
  refresh: async () => {},
  setActiveConversation: () => {},
});

export function UnreadProvider({ children }) {
  const { status, user } = useAuth();
  const meId = user?.id || null;
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);

  const refresh = useCallback(async () => {
    if (status !== "authenticated" || !meId) {
      setConversations([]);
      return;
    }
    const { conversations: rows } = await listConversations();
    setConversations(rows || []);
  }, [status, meId]);

  const setActiveConversation = useCallback((convId) => {
    setActiveConvId(convId || null);
  }, []);

  const unreadTotal = useMemo(
    () =>
      (conversations || []).reduce(
        (sum, c) =>
          c.conversation_id === activeConvId || c.archived || c.is_muted
            ? sum
            : sum + (Number(c.unread_count) || 0),
        0
      ),
    [conversations, activeConvId]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (status !== "authenticated" || !meId) return undefined;
    const unsub = subscribeToInbox(() => refresh());
    return unsub;
  }, [status, meId, refresh]);

  useEffect(() => {
    function onFocus() {
      refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const value = useMemo(
    () => ({
      unreadTotal,
      hasUnread: unreadTotal > 0,
      refresh,
      setActiveConversation,
    }),
    [unreadTotal, refresh, setActiveConversation]
  );

  return (
    <UnreadContext.Provider value={value}>{children}</UnreadContext.Provider>
  );
}

export function useUnread() {
  return useContext(UnreadContext);
}
