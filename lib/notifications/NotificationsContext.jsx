"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useAuth } from "../auth/AuthContext";
import {
  clearNotifications,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from "./api";

const NotificationsContext = createContext({
  notifications: [],
  unreadCount: 0,
  hasUnread: false,
  refresh: async () => {},
  markRead: async () => {},
  markAllRead: async () => {},
  clearAll: async () => {},
});

function currentRelativeUrl() {
  if (typeof window === "undefined") return "";
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  let path = window.location.pathname || "";
  if (base && path.startsWith(base)) path = path.slice(base.length) || "/";
  return path + (window.location.search || "");
}

function linksMatch(a, b) {
  if (!a || !b) return false;
  const norm = (s) => s.replace(/\/(\?)/, "$1").replace(/\/$/, "");
  return norm(a) === norm(b);
}

export function NotificationsProvider({ children }) {
  const { status, user } = useAuth();
  const meId = user?.id || null;
  const [notifications, setNotifications] = useState([]);

  const refresh = useCallback(async () => {
    if (status !== "authenticated" || !meId) {
      setNotifications([]);
      return;
    }
    const { notifications: rows } = await listNotifications();
    setNotifications(rows || []);
  }, [status, meId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (status !== "authenticated" || !meId) return undefined;
    const unsub = subscribeToNotifications((row) => {
      const onItsPage = linksMatch(row.link, currentRelativeUrl());
      const incoming = onItsPage
        ? { ...row, read_at: row.read_at || new Date().toISOString() }
        : row;
      setNotifications((prev) =>
        prev.some((n) => n.id === row.id)
          ? prev.map((n) => (n.id === row.id ? { ...n, ...incoming } : n))
          : [incoming, ...prev]
      );
      if (onItsPage && !row.read_at) markNotificationRead(row.id);
    });
    return unsub;
  }, [status, meId]);

  useEffect(() => {
    function onFocus() {
      refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const markRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id && !n.read_at
          ? { ...n, read_at: new Date().toISOString() }
          : n
      )
    );
    await markNotificationRead(id);
  }, []);

  const markAllRead = useCallback(async () => {
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => (n.read_at ? n : { ...n, read_at: now }))
    );
    await markAllNotificationsRead();
  }, []);

  const clearAll = useCallback(async () => {
    setNotifications([]);
    const { error } = await clearNotifications();
    if (error) refresh();
  }, [refresh]);

  const unreadCount = notifications.reduce(
    (sum, n) => sum + (n.read_at ? 0 : 1),
    0
  );

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        hasUnread: unreadCount > 0,
        refresh,
        markRead,
        markAllRead,
        clearAll,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
