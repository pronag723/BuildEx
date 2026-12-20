import { publicAsset } from "../../app/home/utils";

export const wallpapers = ["glass", "graphite", "orbits", "lenses"];

export function selectedWallpaper(user) {
  const id = user?.user_metadata?.chat_wallpaper;
  return wallpapers.includes(id) ? id : "glass";
}

export function wallpaperUrl(id, suffix = "") {
  return publicAsset(`/backgrounds/chat-${id}${suffix}.webp`);
}

export function wallpaperStyle(user) {
  const id = selectedWallpaper(user);
  return {
    "--chat-portrait": `url("${wallpaperUrl(id)}")`,
    "--chat-landscape": `url("${wallpaperUrl(id, "-wide")}")`,
  };
}
