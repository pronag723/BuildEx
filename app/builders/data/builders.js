
import { STYLES, BUILD_TYPES, ITEMS_PER_PAGE } from "./offers";
import { seededShuffle } from "./feedOrder";
import { experienceYears } from "../../../lib/works/format.mjs";

export { STYLES, BUILD_TYPES, ITEMS_PER_PAGE };

export const SORT_OPTIONS = [
  { key: "featured",   label: "Recommended" },
  { key: "newest",     label: "Recently Joined" },
];

export const DEFAULT_SORT = "featured";

export const EXPERIENCE_OPTIONS = [1, 3, 5];

export function filterBuilders(builders, filters) {
  const { query = "", buildTypes = [], minYears = 0 } = filters;

  return builders.filter((b) => {
    if (query) {
      const q = query.toLowerCase();
      const match =
        b.display_name.toLowerCase().includes(q) ||
        b.username.toLowerCase().includes(q) ||
        (b.bio || "").toLowerCase().includes(q) ||
        (b.build_types || []).some((t) => t.toLowerCase().includes(q));
      if (!match) return false;
    }

    if (minYears > 0) {
      const years = experienceYears(b.building_since);
      if (years === null || years < minYears) return false;
    }
    if (buildTypes.length > 0 && !buildTypes.some((t) => b.build_types.includes(t))) return false;

    return true;
  });
}

export function sortBuilders(builders, sort, seed = 0) {
  const result = [...builders];
  switch (sort) {
    case "newest":
      return result.sort(
        (a, b) => new Date(b.member_since || 0) - new Date(a.member_since || 0)
      );
    case "featured":
    default:
      return seededShuffle(
        result.sort((a, b) => (a.username || "").localeCompare(b.username || "")),
        seed
      );
  }
}
