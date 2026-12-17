/**
 * Remote hosts product/category images may be loaded from. Used both by
 * next.config.ts (image optimiser allowlist) and by the admin actions, so an
 * admin can never save a URL the storefront would refuse to render.
 * Add your own CDN with EXTRA_IMAGE_HOSTS="cdn.example.com,images.example.org".
 */
export const IMAGE_HOSTS: string[] = [
  "images.unsplash.com",
  "*.supabase.co",
  ...(process.env.EXTRA_IMAGE_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean),
];

export function isAllowedImageUrl(src: string) {
  if (src.startsWith("/") && !src.startsWith("//")) return true;
  try {
    const u = new URL(src);
    if (u.protocol !== "https:") return false;
    return IMAGE_HOSTS.some((h) => (h.startsWith("*.") ? u.hostname.endsWith(h.slice(1)) : u.hostname === h));
  } catch {
    return false;
  }
}
