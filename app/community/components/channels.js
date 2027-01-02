
import { useCallback, useEffect, useState } from "react";
import { withBase } from "../../home/utils";

export const CHANNELS = {
  rules: { key: "rules", icon: "shield", category: "important" },
  updates: { key: "updates", icon: "verified", category: "important", href: "/chats?c=updates", auth: true },
  chat: { key: "chat", icon: "chatRoom", category: "community", space: "chat", rule: "global-chat" },
  showcase: { key: "showcase", icon: "grid", category: "community", space: "showcase", kind: "showcase", rule: "showcase" },
  library: { key: "library", icon: "file", category: "community", space: "showcase", kind: "library", rule: "library" },
  contests: { key: "contests", icon: "trophy", category: "community", space: "showcase", kind: "contest", rule: "contests" },
  requests: { key: "requests", icon: "briefcase", category: "community", space: "requests", rule: "requests-and-responses" },
  questions: { key: "questions", icon: "help", category: "discussions", space: "discussions", kind: "question", rule: "discussions" },
  guides: { key: "guides", icon: "book", category: "discussions", space: "discussions", kind: "guide", rule: "discussions" },
  academy: { key: "academy", icon: "book", category: "community", space: "showcase", kind: "guide", rule: "discussions" },
  team: { key: "team", icon: "team", category: "discussions", space: "discussions", kind: "team", rule: "team-search" },
  ideas: { key: "ideas", icon: "bulb", category: "discussions", space: "discussions", kind: "idea", rule: "discussions" },
  discussions: { key: "discussions", icon: "chat", category: "discussions", space: "discussions", kind: null, rule: "discussions" },
  saved: { key: "saved", icon: "bookmark", category: "mine", space: "mine", auth: true },
  mytopics: { key: "mytopics", icon: "pencil", category: "mine", space: "mine", auth: true },
};

export const CATEGORIES = [
  { key: "important", channels: ["rules", "updates"] },
  { key: "community", channels: ["chat", "showcase", "library", "academy", "contests", "requests"] },
  { key: "discussions", channels: ["questions", "guides", "team", "ideas"] },
  { key: "mine", channels: ["saved", "mytopics"], auth: true },
];

export const SPACES = [
  { key: "home", icon: "home" },
  { key: "chat", icon: "chatRoom", categories: ["community"], only: ["chat"] },
  { key: "showcase", icon: "grid", categories: ["community"], only: ["showcase", "library", "academy", "contests"] },
  { key: "requests", icon: "briefcase", categories: ["community"], only: ["requests"] },
  { key: "discussions", icon: "chat", categories: ["discussions"] },
  { key: "mine", icon: "user", categories: ["mine"], auth: true },
];

export const DEFAULT_CHANNEL = "showcase";

export function hasTopics(key) {
  const c = CHANNELS[key];
  return Boolean(c) && (c.kind !== undefined || key === "mytopics" || key === "saved");
}

export function channelForKind(kind) {
  return Object.values(CHANNELS).find((c) => c.kind === kind)?.key || "discussions";
}

export function ruleHref(anchor) {
  return anchor ? `/community?s=rules&r=${anchor}` : "/community?s=rules";
}

export function pushCommunity(url) {
  const depth = Number(window.history.state?.cDepth) || 0;
  window.history.pushState({ ...(window.history.state || {}), cDepth: depth + 1 }, "", withBase(url));
  window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
  window.scrollTo({ top: 0 });
}

export function channelHref(key, topic = null) {
  const c = CHANNELS[key];
  if (c?.href) return c.href;
  if (!key) return "/community";
  return topic ? `/community?s=${key}&t=${topic}` : `/community?s=${key}`;
}

export function categoriesFor(space, signedIn) {
  const spec = SPACES.find((s) => s.key === space) || SPACES[0];
  return CATEGORIES.filter((cat) => (!cat.auth || signedIn) && (!spec.categories || spec.categories.includes(cat.key)))
    .map((cat) => ({
      ...cat,
      channels: cat.channels
        .filter((k) => !CHANNELS[k].auth || signedIn)
        .filter((k) => !spec.only || spec.only.includes(k)),
    }))
    .filter((cat) => cat.channels.length > 0);
}

export function readLocation() {
  if (typeof window === "undefined") return { channel: null, topic: null, rule: null };
  const params = new URLSearchParams(window.location.search);
  const s = params.get("s");
  const channel = s && CHANNELS[s] && !CHANNELS[s].href ? s : null;
  const topic = params.get("t");
  const rule = channel === "rules" ? params.get("r") : null;
  return { channel, topic: channel && hasTopics(channel) && topic ? topic : null, rule };
}


const COLLAPSED_KEY = "buildex-community-collapsed";

function readCollapsed() {
  try {
    const raw = window.localStorage.getItem(COLLAPSED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((k) => typeof k === "string") : [];
  } catch {
    return [];
  }
}

export function useCollapsedCategories() {
  const [collapsed, setCollapsed] = useState([]);
  useEffect(() => {
    setCollapsed(readCollapsed());
  }, []);
  const toggle = useCallback((key) => {
    setCollapsed((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        window.localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
      } catch {
      }
      return next;
    });
  }, []);
  return [collapsed, toggle];
}


export function useMediaQuery(query) {
  const [matches, setMatches] = useState(null);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const apply = () => setMatches(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [query]);
  return matches;
}

export function useIsDesktop() {
  return useMediaQuery("(min-width: 1024px)");
}
