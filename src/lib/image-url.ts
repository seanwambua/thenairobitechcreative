/**
 * Validation for image links entered in the media library.
 *
 * Only direct `https` links on hosts that `next.config.ts` already allows for
 * `<Image>` are accepted, so a pasted link can never render through an
 * unexpected origin (or a `javascript:`/`data:` payload).
 */

/** Hosts allowed for `<Image>` in next.config.ts remotePatterns. Keep in sync. */
export const ALLOWED_IMAGE_HOSTS = [
  'res.cloudinary.com',
  'images.unsplash.com',
  'placehold.co',
  'picsum.photos',
  'zohobookings.com',
] as const;

/**
 * Returns true when `value` is an absolute `https:` URL on an allow-listed
 * host, with no embedded credentials.
 */
export function isAllowedImageUrl(value: string | null | undefined): boolean {
  const raw = (value ?? '').trim();
  if (!raw) return false;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }

  if (url.protocol !== 'https:') return false;
  if (url.username || url.password) return false;
  return (ALLOWED_IMAGE_HOSTS as readonly string[]).includes(url.hostname.toLowerCase());
}

/**
 * Derives a human-friendly asset name from a Cloudinary public id, e.g.
 * `NTC/hero_image.png` → `hero image`. Falls back to "Untitled asset".
 */
export function cloudinaryLibraryName(publicId: string): string {
  const base = publicId.split('/').filter(Boolean).pop() ?? '';
  const withoutExt = base.replace(/\.[a-z0-9]+$/i, '');
  const name = withoutExt.replace(/[_+]+/g, ' ').replace(/\s+/g, ' ').trim();
  return name || 'Untitled asset';
}
