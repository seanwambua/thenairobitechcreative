/**
 * Pure helpers for the passwordless magic-link sign-in flow (no database, no
 * network).
 *
 * The raw token is only ever sent to the user (email link); the database stores
 * its SHA-256 hash in `VerificationToken.token`, so a leaked table cannot be
 * replayed to sign in. Tokens are namespaced per email under the
 * `magic-link:<email>` identifier so they can never collide with other
 * verification flows that share the table.
 */
import { createHash, randomBytes } from 'node:crypto';

/** Sign-in links stay valid for 15 minutes. */
export const MAGIC_LINK_TTL_MS = 15 * 60 * 1000;

/**
 * Hashes a magic-link token with SHA-256 (hex). Tokens are 256-bit random
 * values, so a fast hash is sufficient — no password-style KDF is needed here.
 */
export function hashMagicToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Generates a fresh sign-in token: 32 random bytes as 64 hex characters, plus
 * the hash that is persisted for later comparison.
 */
export function generateMagicToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashMagicToken(token) };
}

/** Returns the expiry timestamp for a token issued at `now` (defaults to now). */
export function magicTokenExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + MAGIC_LINK_TTL_MS);
}

/**
 * Namespaced `VerificationToken.identifier` for an email address, so one active
 * sign-in token per address can be deleted/replaced without touching other
 * identifiers in the shared table.
 */
export function magicIdentifier(email: string): string {
  return `magic-link:${email.trim().toLowerCase()}`;
}

/**
 * Returns true while a stored token's expiry is still in the future. A token
 * that expires exactly at `now` counts as dead.
 */
export function isMagicTokenLive(expires: Date, now: Date = new Date()): boolean {
  return expires.getTime() > now.getTime();
}

/**
 * Prisma `where` clause for pruning the already-expired tokens of one
 * identifier. Live tokens are never touched, so several emailed links can
 * coexist until they expire or are used one by one.
 */
export function expiredMagicTokenWhere(
  identifier: string,
  now: Date = new Date()
): { identifier: string; expires: { lt: Date } } {
  return { identifier, expires: { lt: now } };
}

/**
 * Builds the sign-in link pointing at `/auth/magic` with URL-encoded `email`
 * and `token` query parameters, plus the optional `callbackUrl` to return to
 * after sign-in. Any trailing slashes on `baseUrl` are removed.
 */
export function buildMagicLinkUrl(
  baseUrl: string,
  email: string,
  token: string,
  callbackUrl?: string
): string {
  const base = baseUrl.replace(/\/+$/, '');
  const params = new URLSearchParams({ email, token });
  if (callbackUrl) params.set('callbackUrl', callbackUrl);
  return `${base}/auth/magic?${params.toString()}`;
}
