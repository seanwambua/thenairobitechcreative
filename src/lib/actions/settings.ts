'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { describeError } from '@/lib/security/log';

/**
 * Reads a single key from the settings table. Public read. A database
 * connection failure is logged and treated as "unset" so pages fall back to
 * their defaults instead of crashing.
 * @param key - setting key to look up.
 * @returns the stored value, or null when the key is unset.
 */
export async function getSetting(key: string): Promise<string | null> {
  try {
    const result = await prisma.settings.findUnique({
      where: { key },
    });
    return result?.value ?? null;
  } catch (error) {
    console.error('[GET_SETTING_ERROR]:', describeError(error));
    return null;
  }
}

/**
 * Reads several settings keys in one query, filling gaps with null. Public
 * read; on a database failure every key resolves to null so callers can use
 * their fallback artwork and copy.
 * @param keys - setting keys to look up; an empty list returns an empty object.
 * @returns a map of key to its stored value or null.
 */
export async function getSettings(
  keys: string[] = []
): Promise<Record<string, string | null>> {
  if (keys.length === 0) {
    return {};
  }

  const settings: Record<string, string | null> = {};
  keys.forEach((key) => {
    settings[key] = null;
  });

  try {
    const settingsMap = await prisma.settings.findMany({
      where: { key: { in: keys } },
    });
    keys.forEach((key) => {
      const found = settingsMap.find((s) => s.key === key);
      settings[key] = found?.value ?? null;
    });
  } catch (error) {
    console.error('[GET_SETTINGS_ERROR]:', describeError(error));
  }

  return settings;
}

/**
 * Creates or overwrites a single setting value.
 *
 * Requires an authenticated ADMIN session. Revalidates the root and dashboard
 * layouts.
 * @param key - setting key to upsert.
 * @param value - new value.
 */
export async function updateSetting(key: string, value: string | null) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  await prisma.settings.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });

  // Revalidate all paths that might use settings
  revalidatePath('/', 'layout');
  revalidatePath('/dashboard', 'layout');
}

/**
 * Upserts many settings in one transaction.
 *
 * Requires an authenticated ADMIN session. Revalidates the root and dashboard
 * layouts plus `/services`.
 * @param data - map of setting key to new value.
 */
export async function updateSettings(data: Record<string, string | null>) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  const transactions = Object.entries(data).map(([key, value]) =>
    prisma.settings.upsert({
      where: { key },
      update: { value },
      create: { key, value: value ?? '' },
    })
  );

  await prisma.$transaction(transactions);

  revalidatePath('/', 'layout');
  revalidatePath('/dashboard', 'layout');
  revalidatePath('/services');
}
