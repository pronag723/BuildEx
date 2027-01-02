
import { translate } from "../i18n/translate.mjs";

export const CONTACT_LINK_MAX = 200;
export const CONTACT_LINKS_MAX = 8;

const HTTPS_URL =
  /^https:\/\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+(?::[0-9]{1,5})?(?:\/[^\s"'<>\\`]*)?$/;

const PLATFORMS = [
  {
    key: "discord",
    label: "Discord",
    icon: "chat",
    handle: /^[A-Za-z0-9._]{2,32}(?:#[0-9]{4})?$/,
    handlePrefix: "",
    url: /^https:\/\/(?:discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\/[A-Za-z0-9-]{1,64}$/,
    baseUrl: null,
    placeholder: "yourname or https://discord.gg/abc123",
    hint: "Your Discord username, or an invite link to your server.",
  },
  {
    key: "telegram",
    label: "Telegram",
    icon: "send",
    handle: /^@[A-Za-z0-9_]{5,32}$/,
    handlePrefix: "@",
    urlHandlePrefix: "",
    url: /^https:\/\/(?:t\.me|telegram\.me)\/[A-Za-z0-9_]{5,32}$/,
    baseUrl: "https://t.me/",
    placeholder: "@yourname",
    hint: "Your @username, or the t.me link to your profile.",
  },
  {
    key: "youtube",
    label: "YouTube",
    icon: "play",
    handle: /^@[A-Za-z0-9._-]{3,30}$/,
    handlePrefix: "@",
    urlHandlePrefix: "@",
    url: /^https:\/\/(?:(?:www\.|m\.)?youtube\.com|youtu\.be)\/[A-Za-z0-9@._\-/]{1,80}$/,
    baseUrl: "https://www.youtube.com/",
    placeholder: "@yourchannel",
    hint: "Your @channel handle, or a youtube.com link.",
  },
  {
    key: "twitch",
    label: "Twitch",
    icon: "video",
    handle: /^[A-Za-z0-9_]{4,25}$/,
    handlePrefix: "",
    urlHandlePrefix: "",
    url: /^https:\/\/(?:www\.)?twitch\.tv\/[A-Za-z0-9_]{4,25}$/,
    baseUrl: "https://twitch.tv/",
    placeholder: "yourchannel",
    hint: "Your Twitch channel name.",
  },
  {
    key: "tiktok",
    label: "TikTok",
    icon: "music",
    handle: /^@[A-Za-z0-9._]{2,24}$/,
    handlePrefix: "@",
    urlHandlePrefix: "@",
    url: /^https:\/\/(?:www\.)?tiktok\.com\/@[A-Za-z0-9._]{2,24}$/,
    baseUrl: "https://www.tiktok.com/",
    placeholder: "@yourname",
    hint: "Your @username on TikTok.",
  },
  {
    key: "instagram",
    label: "Instagram",
    icon: "camera",
    handle: /^@[A-Za-z0-9._]{1,30}$/,
    handlePrefix: "@",
    urlHandlePrefix: "",
    url: /^https:\/\/(?:www\.)?instagram\.com\/[A-Za-z0-9._]{1,30}\/?$/,
    baseUrl: "https://instagram.com/",
    placeholder: "@yourname",
    hint: "Your @username on Instagram.",
  },
  {
    key: "x",
    label: "X / Twitter",
    icon: "at",
    handle: /^@[A-Za-z0-9_]{1,15}$/,
    handlePrefix: "@",
    urlHandlePrefix: "",
    url: /^https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}$/,
    baseUrl: "https://x.com/",
    placeholder: "@yourname",
    hint: "Your @username on X.",
  },
  {
    key: "other",
    label: "Website",
    icon: "link",
    handle: null,
    handlePrefix: "",
    url: HTTPS_URL,
    baseUrl: null,
    placeholder: "https://yoursite.com",
    hint: "Any other page clients should see. Must start with https://.",
  },
];

export const CONTACT_LINK_TYPES = PLATFORMS.map(
  ({ key, label, icon, placeholder, hint }) => ({ key, label, icon, placeholder, hint })
);

export const CONTACT_LINK_KEYS = PLATFORMS.map((p) => p.key);

function platform(type) {
  return PLATFORMS.find((p) => p.key === type) || null;
}

export function contactLinkTypeMeta(type) {
  const p = platform(type);
  return p ? { key: p.key, label: p.label, icon: p.icon, placeholder: p.placeholder, hint: p.hint } : null;
}

export function normalizeContactLink(type, raw) {
  const p = platform(type);
  let value = String(raw ?? "").trim();
  if (!value) return "";
  if (value.length > CONTACT_LINK_MAX) value = value.slice(0, CONTACT_LINK_MAX);

  value = value.replace(/^([A-Za-z][A-Za-z0-9+.-]*:\/\/)/, (m) => m.toLowerCase());

  if (!p || /^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(value)) return value;

  if (!p.handle) return value;
  const bare = value.replace(/^@+/, "");
  if (!bare) return "";
  return `${p.handlePrefix}${bare}`;
}

export function contactLinkError(type, raw) {
  const p = platform(type);
  if (!p) return translate("platforms.errors.pick");
  const value = normalizeContactLink(type, raw);
  if (!value) return null;
  if (value.length > CONTACT_LINK_MAX) return translate("platforms.errors.tooLong", { max: CONTACT_LINK_MAX });

  if (p.url.test(value)) return null;
  if (p.handle && p.handle.test(value)) return null;

  if (!p.handle) {
    return translate("platforms.errors.httpsOnly");
  }
  return translate(
    p.handlePrefix === "@" ? "platforms.errors.notAtHandle" : "platforms.errors.notHandle",
    { platform: translate(`platforms.${p.key}.label`) }
  );
}

export function isValidContactLink(type, raw) {
  const value = normalizeContactLink(type, raw);
  return Boolean(value) && contactLinkError(type, value) === null;
}

export function buildContactLinks(rows) {
  const out = {};
  for (const row of Array.isArray(rows) ? rows : []) {
    if (Object.keys(out).length >= CONTACT_LINKS_MAX) break;
    const type = row?.type;
    if (!platform(type) || out[type] !== undefined) continue;
    const value = normalizeContactLink(type, row?.value);
    if (!value || !isValidContactLink(type, value)) continue;
    out[type] = value;
  }
  return out;
}

export function readContactLinks(contactLinks) {
  if (!contactLinks || typeof contactLinks !== "object" || Array.isArray(contactLinks)) {
    return [];
  }
  const out = [];
  for (const p of PLATFORMS) {
    const value = contactLinks[p.key];
    if (typeof value !== "string") continue;
    const normalized = normalizeContactLink(p.key, value);
    if (!normalized || !isValidContactLink(p.key, normalized)) continue;
    out.push({
      type: p.key,
      value: normalized,
      label: p.label,
      icon: p.icon,
      href: contactLinkHref(p.key, normalized),
      text: contactLinkText(p.key, normalized),
    });
    if (out.length >= CONTACT_LINKS_MAX) break;
  }
  return out;
}

export function contactLinkHref(type, value) {
  const p = platform(type);
  if (!p) return null;
  const v = normalizeContactLink(type, value);
  if (!v || !isValidContactLink(type, v)) return null;
  if (p.url.test(v)) return v;
  if (p.baseUrl && p.handle && p.handle.test(v)) {
    const bare = v.replace(/^@+/, "");
    const built = `${p.baseUrl}${p.urlHandlePrefix || ""}${bare}`;
    return p.url.test(built) && HTTPS_URL.test(built) ? built : null;
  }
  return null;
}

export function contactLinkText(type, value) {
  const v = normalizeContactLink(type, value);
  if (!v) return "";
  if (!/^https:\/\//.test(v)) return v;
  return v.replace(/^https:\/\/(?:www\.)?/, "").replace(/\/$/, "");
}
