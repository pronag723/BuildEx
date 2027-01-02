"use client";


import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSupabaseClient } from "../../../lib/supabase/client";
import { subscribeChat } from "../../../lib/community/chat";
import { categoriesFor } from "./channels";

const KEY = "buildex-community-seen";
const KINDS = { questions: "question", guides: "guide", ideas: "idea", team: "team" };
const OTHER_KINDS = { contests: "contest" };
const PEEK = 6;

export const UnreadContext = createContext({ unread: new Set() });

export function useUnread() {
  return useContext(UnreadContext).unread;
}

export function spaceHasUnread(space, signedIn, unread) {
  if (!unread || unread.size === 0) return false;
  return categoriesFor(space, signedIn).some((cat) => cat.channels.some((k) => unread.has(k)));
}

function readStore() {
  try {
    const raw = window.localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && typeof data === "object" && typeof data.base === "string") {
      return { base: data.base, seen: data.seen && typeof data.seen === "object" ? data.seen : {} };
    }
    const fresh = { base: new Date().toISOString(), seen: {} };
    window.localStorage.setItem(KEY, JSON.stringify(fresh));
    return fresh;
  } catch {
    return null;
  }
}

function writeStore(store) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
  }
}

const ms = (iso) => {
  const n = Date.parse(iso || "");
  return Number.isFinite(n) ? n : 0;
};

const newest = (rows, me) =>
  Math.max(0, ...(rows || []).filter((r) => r && (!me || r.author_id !== me)).map((r) => ms(r.created_at)));

async function fetchLatest(me) {
  const supabase = getSupabaseClient();
  if (!supabase) return {};
  const rpc = (name, args) => supabase.rpc(name, args).then(({ data, error }) => (error ? [] : data || []));
  const topicChannels = { ...KINDS, ...OTHER_KINDS };
  const [showcase, requests, library, ...topics] = await Promise.all([
    rpc("list_community_chat", { p_before: null, p_limit: PEEK }),
    rpc("list_showcase_posts", { p_sort: "new", p_style: null, p_scope: "all", p_limit: PEEK, p_offset: 0 }),
    rpc("list_public_briefs", { p_status: "open", p_type: null, p_mine: false, p_limit: 1, p_offset: 0 }),
    rpc("list_library_items", { p_sort: "new", p_scope: "all", p_limit: PEEK, p_offset: 0 }),
    ...Object.values(topicChannels).map((kind) =>
      rpc("list_forum_topics", { p_kind: kind, p_sort: "new", p_scope: "all", p_limit: PEEK, p_offset: 0 })
    ),
  ]);
  const out = {
    showcase: newest(showcase, me),
    requests: newest(requests.filter((b) => !b.is_mine), null),
    library: newest(library, me),

  };
  Object.keys(topicChannels).forEach((key, i) => {
    out[key] = newest(topics[i], me);
  });
  return out;
}

export function useChannelUnread(channel, me, ready) {
  const [store, setStore] = useState(null);
  const [latest, setLatest] = useState({});

  useEffect(() => {
    setStore(readStore());
  }, []);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    fetchLatest(me).then((data) => {
      if (!cancelled) setLatest(prev=>({...prev,...data}));
    });
    return () => {
      cancelled = true;
    };
  }, [me, ready]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    const seen = () => {
      if (me && channel === "chat" && !document.hidden)
        getSupabaseClient()?.from("community_mail").update({seen_at:new Date().toISOString()}).eq("person",me).then(()=>{});
    };
    const update = row => {
      if (!active || !row || row.hidden_at || row.author_id === me) return;
      setLatest(prev=>({...prev,chat:Math.max(prev.chat || 0,ms(row.created_at))}));
      seen();
    };
    const refresh = async () => {
      const client=getSupabaseClient();
      if (!client || document.hidden) return;
      const {data}=await client.rpc("list_community_chat",{p_before:null,p_limit:PEEK});
      if(active && data) setLatest(prev=>({...prev,chat:Math.max(prev.chat || 0,newest(data,me))}));
    };
    const unsubscribe=subscribeChat(update);
    refresh();
    const timer=setInterval(refresh,60000);
    seen();
    document.addEventListener("visibilitychange",seen);
    window.addEventListener("focus",refresh);
    return ()=>{active=false;unsubscribe();clearInterval(timer);document.removeEventListener("visibilitychange",seen);window.removeEventListener("focus",refresh)};
  },[channel,me,ready]);

  const mark = useCallback((key) => {
    const keys = key === "discussions" ? Object.keys(KINDS) : [key];
    setStore((prev) => {
      if (!prev) return prev;
      const now = new Date().toISOString();
      const next = { ...prev, seen: { ...prev.seen } };
      keys.forEach((k) => {
        next.seen[k] = now;
      });
      writeStore(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!channel) return undefined;
    mark(channel);
    return () => mark(channel);
  }, [channel, mark]);

  const unread = useMemo(() => {
    const set = new Set();
    if (!store) return set;
    for (const [key, at] of Object.entries(latest)) {
      if (at > ms(store.seen[key] || store.base) && key !== channel) set.add(key);
    }
    if (Object.keys(KINDS).some((k) => set.has(k)) && channel !== "discussions") set.add("discussions");
    return set;
  }, [store, latest, channel]);

  return unread;
}
