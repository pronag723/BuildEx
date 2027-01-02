
import { hasKey, translate } from "./translate.mjs";

export function styleChipLabel(value, lang) {
  if (typeof value !== "string") return value;
  const key = `styles.${value}`;
  return hasKey(lang, key) ? translate(key, null, lang) : value;
}
