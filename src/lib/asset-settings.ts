/**
 * Keeps site settings in sync when a matching media-library asset is saved.
 *
 * Assets named `logo`, `heroImage` or `founderImage` mirror the `Settings` rows
 * the public site reads, so creating/updating one of those assets updates the
 * setting (and callers revalidate the site).
 */
import prisma from '@/lib/prisma';

/** Asset names that mirror a site-wide setting (same name as the setting key). */
export const SYNCED_ASSET_SETTING_KEYS = [
  'logo',
  'heroImage',
  'founderImage',
  'aboutSkylineImage',
  'aboutWhyImage',
  'servicesHeaderImage',
  'servicesSectionImage',
] as const;

/** One of the setting keys that assets can mirror. */
export type SyncedSettingKey = (typeof SYNCED_ASSET_SETTING_KEYS)[number];

/**
 * Returns the setting key an asset name mirrors (case-insensitive, trimmed), or
 * `null` for ordinary library assets that should not touch settings.
 */
export function syncedSettingKeyForAsset(name: string): SyncedSettingKey | null {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  return (
    SYNCED_ASSET_SETTING_KEYS.find((key) => key.toLowerCase() === normalized) ?? null
  );
}

/**
 * Upserts the `Settings` row for an asset when its name mirrors a setting.
 * @returns the setting key that was updated, or `null` when the asset is not a
 * setting-backed one (callers only need to revalidate when a key is returned).
 */
export async function syncSettingFromAsset(
  name: string,
  url: string
): Promise<SyncedSettingKey | null> {
  const key = syncedSettingKeyForAsset(name);
  if (!key) return null;

  await prisma.settings.upsert({
    where: { key },
    update: { value: url },
    create: { key, value: url },
  });

  return key;
}
