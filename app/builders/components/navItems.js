import { BUILDER_ONBOARDING_START } from "../../../lib/onboarding/state";


export const catalogNavItems = [
  { path: "/", key: "builders", label: "Builders" },
  { path: "/community", key: "community", label: "Community" },
  { path: "/chats", key: "messages", label: "Messages", auth: true },
  { path: "/about", key: "about", label: "About" },
  { path: BUILDER_ONBOARDING_START, key: "becomeBuilder", label: "Become a builder", notBuilder: true },
];

export function catalogNavItemsFor(signedIn, isBuilder = null, { bar = false } = {}) {
  return catalogNavItems.filter(
    (item) =>
      (!item.auth || signedIn) &&
      (!item.notBuilder || (isBuilder === false && !(bar && signedIn)))
  );
}

export const isAboutPath = (pathname) => (pathname || "").replace(/\/+$/, "") === "/about";

export function isNavActive(pathname, path, activeSection = null) {
  if (!pathname || !path) return false;
  const hash = path.indexOf("#");
  if (hash !== -1) {
    return isAboutPath(pathname) && path.slice(0, hash) === "/about" && path.slice(hash + 1) === activeSection;
  }
  if (path === "/about") return isAboutPath(pathname) && !activeSection;
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
}
