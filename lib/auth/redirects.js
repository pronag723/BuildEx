const DEFAULT_AFTER_LOGIN = "/";

const SAFE_PATH = /^\/(?!\/)[^?#\s]*(\?[^\s#]*)?$/;

export function sanitizeRedirect(value) {
  if (!value || typeof value !== "string") return DEFAULT_AFTER_LOGIN;
  if (!SAFE_PATH.test(value)) return DEFAULT_AFTER_LOGIN;
  if (value.startsWith("/login") || value.startsWith("/auth/")) {
    return DEFAULT_AFTER_LOGIN;
  }
  return value;
}

export function resolvePostLoginPath(profile, target) {
  return sanitizeRedirect(target);
}

export function buildLoginUrl(currentPath, basePath = "") {
  const target = sanitizeRedirect(currentPath);
  const prefix = basePath || "";
  if (target === DEFAULT_AFTER_LOGIN) return `${prefix}/login`;
  return `${prefix}/login?redirect=${encodeURIComponent(target)}`;
}
