
export { STYLES, BUILD_TYPES } from "../../app/builders/data/offers";

export const HANDLE_MIN = 3;
export const HANDLE_MAX = 24;
export const HANDLE_REGEX = /^[a-z0-9](?:[a-z0-9_]){2,23}$/;

export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 32;

export const BIO_MAX = 320;

export const PORTFOLIO_MAX_IMAGES = 12;
export const PORTFOLIO_MAX_FILE_MB = 8;
export const PORTFOLIO_ACCEPTED_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export const BUCKETS = {
  avatars: "avatars",
  banners: "banners",
  portfolios: "portfolios",
  chatMedia: "chat-media",
  communityMedia: "community-media",
  communityFiles: "community-files",
};
