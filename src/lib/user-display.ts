/**
 * Pure display helpers for showing a signed-in user (avatar initials and a
 * friendly label) without importing any UI or next-auth code.
 */

/** Minimal fields the display helpers read. */
export type DisplayUser = {
  name?: string | null;
  email?: string | null;
};

/**
 * Two-letter initials from the user's name (first letters of the first two
 * words), falling back to the email local part, and `??` when neither exists.
 */
export function userInitials(user: DisplayUser): string {
  const source = (user.name?.trim() || user.email?.trim() || '').trim();
  if (!source) return '??';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

/**
 * Friendly label: trimmed full name, else the email local part, else "Account".
 */
export function userDisplayName(user: DisplayUser): string {
  return user.name?.trim() || user.email?.split('@')[0] || 'Account';
}
