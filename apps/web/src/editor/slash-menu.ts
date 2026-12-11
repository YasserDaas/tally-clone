/** Default BlockNote slash-menu item keys we support, in display order (Content blocks only). */
const SUPPORTED_KEYS = ["paragraph", "heading", "heading_2", "heading_3"] as const;

/** Trim BlockNote's default slash-menu items to what a Form supports. */
export function supportedSlashItems<T extends { key: string }>(defaults: T[]): T[] {
  return SUPPORTED_KEYS.flatMap((key) => defaults.filter((item) => item.key === key));
}
