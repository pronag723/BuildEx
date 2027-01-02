
const KEEP_KEY = "buildex:feed-keep-order";
const SEED_KEY = "buildex:feed-seed";
const FEED_PATHS = ["/", "/builders"];
const PROFILE_PREFIX = "/builders/profile";

function isFeedPath(pathname) {
  return FEED_PATHS.some((p) => pathname === p || pathname === p + "/");
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle(list, seed) {
  const arr = (list || []).slice();
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function recordNav(pathname) {
  if (typeof pathname !== "string") return;
  try {
    if (pathname.startsWith(PROFILE_PREFIX)) {
      sessionStorage.setItem(KEEP_KEY, "1");
    } else if (isFeedPath(pathname)) {
    } else {
      sessionStorage.removeItem(KEEP_KEY);
    }
  } catch {
  }
}

function randomSeed() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  }
  return Math.floor(Math.random() * 0xffffffff);
}

export function resolveFeedSeed() {
  let keep = false;
  let stored = null;
  try {
    keep = sessionStorage.getItem(KEEP_KEY) === "1";
    const raw = sessionStorage.getItem(SEED_KEY);
    if (raw !== null) stored = Number(raw);
  } catch {
  }

  const seed =
    keep && stored !== null && Number.isFinite(stored) ? stored : randomSeed();

  try {
    sessionStorage.setItem(SEED_KEY, String(seed));
  } catch {
  }

  return seed;
}
