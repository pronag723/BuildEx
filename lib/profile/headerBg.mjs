
export const HEADER_BG_KINDS = ["none", "color", "image"];

export const HEADER_BG_PRESETS = ["#123222", "#15233F", "#2B1834", "#3A2410", "#3B1220", "#0F2E33"];

export const HEADER_BG_DIM_DEFAULT = 45;
export const HEADER_BG_DIM_MAX = 90;

export const HEADER_BG_COLOR_DEFAULT = HEADER_BG_PRESETS[2];

const HEX = /^#[0-9a-fA-F]{6}$/;
const SAFE_URL = /^https:\/\/[^\s"'<>\\`]+$/;

export const isHexColor = (value) => typeof value === "string" && HEX.test(value);

export const NO_HEADER_BG = Object.freeze({
  kind: "none",
  color: null,
  imageUrl: null,
  dim: HEADER_BG_DIM_DEFAULT,
});

function clampDim(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return HEADER_BG_DIM_DEFAULT;
  return Math.max(0, Math.min(HEADER_BG_DIM_MAX, n));
}

export function readHeaderBg(row) {
  if (!row || typeof row !== "object") return NO_HEADER_BG;
  const color = isHexColor(row.header_bg_color) ? row.header_bg_color : null;
  const imageUrl =
    typeof row.header_bg_image_url === "string" && SAFE_URL.test(row.header_bg_image_url)
      ? row.header_bg_image_url
      : null;
  let kind = HEADER_BG_KINDS.includes(row.header_bg_kind) ? row.header_bg_kind : "none";
  if ((kind === "color" && !color) || (kind === "image" && !imageUrl)) kind = "none";
  return { kind, color, imageUrl, dim: row.header_bg_dim == null ? HEADER_BG_DIM_DEFAULT : clampDim(row.header_bg_dim) };
}

export function headerBgRow(bg) {
  const color = isHexColor(bg?.color) ? bg.color.toUpperCase() : null;
  const imageUrl = typeof bg?.imageUrl === "string" && bg.imageUrl ? bg.imageUrl : null;
  let kind = HEADER_BG_KINDS.includes(bg?.kind) ? bg.kind : "none";
  if ((kind === "color" && !color) || (kind === "image" && !imageUrl)) kind = "none";
  return {
    header_bg_kind: kind,
    header_bg_color: color,
    header_bg_image_url: imageUrl,
    header_bg_dim: clampDim(bg?.dim),
  };
}

export const hasHeaderBg = (bg) => Boolean(bg) && bg.kind !== "none";

export function headerBgOverlay(dim) {
  const a = clampDim(dim) / 100;
  const a2 = Math.min(1, a + 0.3);
  return `linear-gradient(to bottom, rgb(var(--canvas) / ${a.toFixed(2)}) 0%, rgb(var(--canvas) / ${a2.toFixed(2)}) 60%, rgb(var(--canvas)) 100%)`;
}

export function storagePathFromUrl(url, userId) {
  if (typeof url !== "string" || !userId) return null;
  const match = url.match(/\/storage\/v1\/object\/public\/portfolios\/([^?#]+)$/);
  if (!match) return null;
  const path = decodeURIComponent(match[1]);
  return path.startsWith(`${userId}/`) && !path.slice(userId.length + 1).includes("/") ? path : null;
}

const animatedThemes = {
  "#256879": ["#092041","#60ebcb","#6c70cd"],
  "#2359A2": ["#091946","#36c1fb","#1f73e5"],
  "#A84C36": ["#42152f","#ffa24b","#ed5367"],
  "#743E97": ["#220c43","#ce6ce2","#6b65fc"],
  "#176953": ["#052926","#95d76b","#10b799"],
  "#484690": ["#100c35","#9499ff","#e1a4f6"],
};

export function headerColorStyle(color) {
  const theme = animatedThemes[color?.toUpperCase()];
  if (theme) {
    const [base,a,b] = theme;
    return {
      backgroundColor:base,
      backgroundImage:"radial-gradient(ellipse at 40% 40%, "+a+"99, transparent 38%), radial-gradient(ellipse at 65% 55%, "+b+"bb, transparent 42%), linear-gradient(125deg,"+base+","+color+")",
      backgroundSize:"180% 210%, 190% 220%, 100% 100%",
      backgroundRepeat:"no-repeat",
      animation:"var(--pass-shimmer, none)"
    };
  }
  if (color?.toUpperCase() === "#205987") {
    return {
      backgroundColor: color,
      backgroundImage: 'linear-gradient(#04172e40, #04172e59), url("/backgrounds/glacial-depths.jpg")',
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  }
  if (color?.toUpperCase() === "#386D67") {
    return {
      backgroundColor: "#06132e",
      backgroundImage: "var(--northern-lights)",
      backgroundSize: "145% 130%, 155% 145%, 135% 135%, 100% 100%",
      backgroundPosition: "25% 35%, 75% 55%, 50% 30%, center",
      backgroundRepeat: "no-repeat",
      animation: "var(--northern-drift, none)",
    };
  }
  if (color?.toUpperCase() !== "#4279BA") return { backgroundColor: color };
  return {
    backgroundColor: color,
    backgroundImage: 'url("/backgrounds/frost-morning.webp")',
    backgroundSize: "100% 100%",
    backgroundRepeat: "no-repeat",
  };
}
