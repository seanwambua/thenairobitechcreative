/**
 * Pure helpers for the password-reset flow (no database, no network).
 *
 * The raw token is only ever sent to the user (email link); the database stores
 * its SHA-256 hash in `VerificationToken.token`, so a leaked table cannot be
 * reused to reset an account.
 */
import { createHash, randomBytes } from 'node:crypto';

/** Reset links stay valid for one hour. */
export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

/**
 * Hashes a reset token with SHA-256 (hex). Tokens are 256-bit random values,
 * so a fast hash is sufficient — no password-style KDF is needed here.
 */
export function hashResetToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Generates a fresh reset token: 32 random bytes as 64 hex characters, plus the
 * hash that is persisted for later comparison.
 */
export function generateResetToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashResetToken(token) };
}

/** Returns the expiry timestamp for a token issued at `now` (defaults to now). */
export function resetTokenExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + RESET_TOKEN_TTL_MS);
}

/**
 * Builds the reset link pointing at `/reset-password` with URL-encoded `token`
 * and `email` query parameters. Any trailing slashes on `baseUrl` are removed.
 */
export function buildResetUrl(baseUrl: string, email: string, token: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  const params = new URLSearchParams({ token, email });
  return `${base}/reset-password?${params.toString()}`;
}
