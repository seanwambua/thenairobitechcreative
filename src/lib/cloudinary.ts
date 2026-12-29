/**
 * Cloudinary configuration + error helpers shared by the upload API route.
 *
 * Kept free of the `cloudinary` SDK so the pure logic is unit-testable and the
 * route can decide between "not configured" (503) and an upstream failure.
 */

import { createHash } from 'node:crypto';

/** Cloudinary folder every upload (server route, signed widgets, preset) writes to. */
export const UPLOAD_FOLDER = 'nairobi_techcreative';

/**
 * Signs Cloudinary upload parameters the way the Admin SDK does:
 * `sha1(sorted "key=value" pairs joined with "&" + api_secret)`.
 * Empty/undefined/null values are skipped, matching Cloudinary's rules.
 * Used by `/api/upload/signature` so browsers can upload without an unsigned
 * preset.
 */
export function signCloudinaryParams(
  params: Record<string, string | number | undefined | null>,
  apiSecret: string
): string {
  const toSign = Object.keys(params)
    .filter((key) => {
      const value = params[key];
      return value !== undefined && value !== null && value !== '';
    })
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return createHash('sha1').update(toSign + apiSecret).digest('hex');
}

/** Environment variables required for server-side Cloudinary uploads. */
export const CLOUDINARY_REQUIRED_KEYS = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
] as const;

type CloudinaryEnv = Partial<
  Record<(typeof CLOUDINARY_REQUIRED_KEYS)[number], string | undefined>
>;

/** Validated Cloudinary credentials. */
export type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

/**
 * Reads the Cloudinary credentials from an env-like object.
 * Returns `null` when any of the three values is missing or blank, so callers
 * can answer 503 instead of hitting the API with partial credentials.
 */
export function readCloudinaryConfig(env: CloudinaryEnv): CloudinaryConfig | null {
  const cloudName = env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

/**
 * Reads the Cloudinary config from `process.env` using literal property access
 * (so Next can inline the values server-side).
 */
export function getServerCloudinaryConfig(): CloudinaryConfig | null {
  return readCloudinaryConfig({
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  });
}

/** HTTP status + safe client message derived from an upload failure. */
export type CloudinaryErrorSummary = { status: number; message: string };

/**
 * Maps a thrown error from the Cloudinary SDK (or our own config check) to an
 * HTTP status and a generic message that never leaks credentials or internals.
 * - missing config → 503
 * - auth rejected (401/403) → 502
 * - payload too large (413) → 413
 * - timeouts → 504
 * - anything else → 500 "Upload failed"
 */
export function summariseCloudinaryError(error: unknown): CloudinaryErrorSummary {
  if (error && typeof error === 'object') {
    const e = error as {
      code?: unknown;
      message?: unknown;
      http_code?: unknown;
      error?: { http_code?: unknown };
    };
    if (e.code === 'CLOUDINARY_NOT_CONFIGURED') {
      return { status: 503, message: 'Image uploads are not configured yet.' };
    }
    if (
      e.code === 'ETIMEDOUT' ||
      (typeof e.message === 'string' && /time(?:d)?\s*out/i.test(e.message))
    ) {
      return { status: 504, message: 'Image upload timed out. Please try again.' };
    }
    const httpCode = e.error?.http_code ?? e.http_code;
    if (httpCode === 401 || httpCode === 403) {
      return { status: 502, message: 'Upload service rejected the request.' };
    }
    if (httpCode === 413) {
      return { status: 413, message: 'Image too large (max 5MB)' };
    }
  }
  return { status: 500, message: 'Upload failed' };
}
