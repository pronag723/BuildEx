
const SEARCH = [
  [["googlequicksearchbox"], "google"],
  [["yandex.ru", "yandex.com", "yandex.by", "yandex.kz", "yandex.ua", "yandex.com.tr", "ya.ru"], "yandex"],
  [["bing.com"], "bing"],
  [["duckduckgo.com"], "duckduckgo"],
  [["search.yahoo.com", "yahoo.com"], "yahoo"],
  [["ecosia.org"], "ecosia"],
  [["search.brave.com"], "brave"],
  [["baidu.com"], "baidu"],
  [["go.mail.ru"], "mail.ru"],
  [["naver.com"], "naver"],
  [["qwant.com"], "qwant"],
  [["startpage.com"], "startpage"],
];

const SOCIAL = [
  [["t.me", "telegram.me", "telegram.org"], "telegram"],
  [["vk.com", "vk.ru", "vkontakte.ru"], "vk"],
  [["youtube.com", "youtu.be"], "youtube"],
  [["reddit.com"], "reddit"],
  [["discord.com", "discord.gg", "discordapp.com"], "discord"],
  [["twitter.com", "x.com", "t.co"], "x"],
  [["tiktok.com"], "tiktok"],
  [["instagram.com"], "instagram"],
  [["facebook.com", "fb.com"], "facebook"],
  [["ok.ru"], "ok"],
  [["dzen.ru"], "dzen"],
  [["twitch.tv"], "twitch"],
  [["pinterest.com"], "pinterest"],
  [["linkedin.com", "lnkd.in"], "linkedin"],
  [["threads.net"], "threads"],
  [["whatsapp.com"], "whatsapp"],
];

const GOOGLE_SEARCH = /(?:^|\.)google\.(?:[a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/;
const GOOGLE_NOT_SEARCH = /^(?:mail|accounts|docs|drive|play|news)\.google\./;

function endsWithLabel(host, domain) {
  return host === domain || host.endsWith(`.${domain}`);
}

function lookup(host, table) {
  for (const [domains, name] of table) {
    if (domains.some((d) => endsWithLabel(host, d))) return name;
  }
  return null;
}

export function referrerHost(referrer) {
  if (!referrer || typeof referrer !== "string") return null;
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/?#:]+)/i.exec(referrer.trim());
  if (!match) return null;
  return match[1].toLowerCase().replace(/^www\./, "") || null;
}

export function cleanLabel(value, max = 80) {
  if (value == null) return null;
  const out = String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9а-яё._~@+-]+/gi, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max);
  return out || null;
}

export function landingPath(pathname, searchParams) {
  let path = String(pathname || "/");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  if (path === "/builders/profile") {
    const handle = cleanLabel(searchParams?.get?.("u"), 40);
    if (handle) path = `${path}/@${handle}`;
  }
  return path.slice(0, 200);
}

export function classifyVisit({ href, referrer, host }) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const params = url.searchParams;
  const ownHost = String(host || url.host).toLowerCase().replace(/^www\./, "");
  const refHost = referrerHost(referrer);

  if (refHost && refHost === ownHost) return null;

  const base = {
    medium: null,
    campaign: null,
    referrer_host: refHost,
    landing_path: landingPath(url.pathname, params),
  };

  const utmSource = cleanLabel(params.get("utm_source"));
  const ref = cleanLabel(params.get("ref"));
  if (utmSource || ref) {
    return {
      ...base,
      channel: "campaign",
      source: utmSource || ref,
      medium: cleanLabel(params.get("utm_medium")),
      campaign: cleanLabel(params.get("utm_campaign"), 120) || (utmSource && ref ? ref : null),
    };
  }
  if (params.get("gclid")) {
    return { ...base, channel: "campaign", source: "google", medium: "cpc" };
  }
  if (params.get("yclid")) {
    return { ...base, channel: "campaign", source: "yandex", medium: "cpc" };
  }

  if (refHost) {
    if (GOOGLE_SEARCH.test(refHost) && !GOOGLE_NOT_SEARCH.test(refHost)) {
      return { ...base, channel: "search", source: "google" };
    }
    const search = lookup(refHost, SEARCH);
    if (search) return { ...base, channel: "search", source: search };
    const social = lookup(refHost, SOCIAL);
    if (social) return { ...base, channel: "social", source: social };
    return { ...base, channel: "referral", source: refHost };
  }

  if (params.get("fbclid")) {
    return { ...base, channel: "social", source: "facebook" };
  }

  return { ...base, channel: "direct", source: null };
}

export function deviceClass(userAgent, maxTouchPoints = 0) {
  const ua = String(userAgent || "");
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "tablet";
  if (/Macintosh/i.test(ua) && maxTouchPoints > 1) return "tablet";
  if (/Mobi|iPhone|iPod|Android|IEMobile|Opera Mini/i.test(ua)) return "mobile";
  return "desktop";
}

export function looksAutomated(userAgent, webdriver = false) {
  if (webdriver) return true;
  return /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|vkshare/i.test(
    String(userAgent || "")
  );
}

export function shouldReplaceTouch(stored, next) {
  if (!next) return false;
  if (!stored) return true;
  return next.channel !== "direct";
}
