import { describe, expect, it } from 'vitest';

import {
  MAGIC_LINK_TTL_MS,
  buildMagicLinkUrl,
  expiredMagicTokenWhere,
  generateMagicToken,
  hashMagicToken,
  isMagicTokenLive,
  magicIdentifier,
  magicTokenExpiry,
} from '@/lib/magic-link';
import { maskEmail } from '@/lib/email';

describe('generateMagicToken', () => {
  it('returns a 64-character lowercase hex token', () => {
    const { token } = generateMagicToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
  });

  it('returns the sha256 hash of the token alongside it', () => {
    const { token, tokenHash } = generateMagicToken();
    expect(tokenHash).toBe(hashMagicToken(token));
    expect(tokenHash).not.toBe(token);
  });

  it('generates a different token every call', () => {
    expect(generateMagicToken().token).not.toBe(generateMagicToken().token);
  });
});

describe('hashMagicToken', () => {
  it('is deterministic and returns 64 hex characters', () => {
    const token = 'a'.repeat(64);
    const first = hashMagicToken(token);
    expect(first).toBe(hashMagicToken(token));
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it('matches the known sha256 digest for a fixed input', () => {
    // sha256("abc")
    expect(hashMagicToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });

  it('differs from the raw token', () => {
    const { token } = generateMagicToken();
    expect(hashMagicToken(token)).not.toBe(token);
  });
});

describe('magicTokenExpiry', () => {
  it('uses a 15-minute TTL', () => {
    expect(MAGIC_LINK_TTL_MS).toBe(15 * 60 * 1000);
  });

  it('adds the TTL to the supplied time', () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    const expiry = magicTokenExpiry(now);
    expect(expiry.getTime() - now.getTime()).toBe(MAGIC_LINK_TTL_MS);
    expect(expiry.toISOString()).toBe('2026-01-01T00:15:00.000Z');
  });

  it('defaults to the current time', () => {
    const before = Date.now();
    const expiry = magicTokenExpiry();
    expect(expiry.getTime()).toBeGreaterThanOrEqual(before + MAGIC_LINK_TTL_MS);
    expect(expiry.getTime()).toBeLessThanOrEqual(Date.now() + MAGIC_LINK_TTL_MS);
  });
});

describe('magicIdentifier', () => {
  it('prefixes the lowercased, trimmed email', () => {
    expect(magicIdentifier('User@Example.COM')).toBe('magic-link:user@example.com');
  });

  it('trims surrounding whitespace', () => {
    expect(magicIdentifier('  a@b.com\n')).toBe('magic-link:a@b.com');
  });
});

describe('isMagicTokenLive', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('is true while the expiry is in the future', () => {
    expect(isMagicTokenLive(new Date(now.getTime() + 1), now)).toBe(true);
    expect(isMagicTokenLive(magicTokenExpiry(now), now)).toBe(true);
  });

  it('is false once the expiry has passed or equals now', () => {
    expect(isMagicTokenLive(new Date(now.getTime() - 1), now)).toBe(false);
    expect(isMagicTokenLive(new Date(now.getTime()), now)).toBe(false);
  });

  it('defaults to the current clock', () => {
    expect(isMagicTokenLive(new Date(Date.now() + 60_000))).toBe(true);
    expect(isMagicTokenLive(new Date(Date.now() - 60_000))).toBe(false);
  });
});

describe('expiredMagicTokenWhere', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('scopes the prune to one identifier and strictly-before-now expiries', () => {
    expect(expiredMagicTokenWhere('magic-link:a@b.com', now)).toEqual({
      identifier: 'magic-link:a@b.com',
      expires: { lt: now },
    });
  });

  it('defaults to the current time', () => {
    const before = Date.now();
    const where = expiredMagicTokenWhere('magic-link:a@b.com');
    expect(where.expires.lt.getTime()).toBeGreaterThanOrEqual(before);
    expect(where.expires.lt.getTime()).toBeLessThanOrEqual(Date.now());
  });
});

describe('magic-link token lifecycle across several requests', () => {
  // In-memory stand-in for the VerificationToken rows of one address: proves
  // the "request again" path only prunes expired rows and that consuming one
  // link leaves an older, still-live link usable.
  type Row = { identifier: string; token: string; expires: Date };

  function signIn(
    rows: Row[],
    email: string,
    rawToken: string,
    now: Date
  ): Row[] {
    const identifier = magicIdentifier(email);
    const tokenHash = hashMagicToken(rawToken);
    const record = rows.find(
      (row) => row.identifier === identifier && row.token === tokenHash
    );
    if (!record) return rows;
    if (!isMagicTokenLive(record.expires, now)) return rows;
    // Single use: consume the presented token only.
    return rows.filter((row) => row !== record);
  }

  it('keeps an earlier emailed link valid after a second request', () => {
    const t0 = new Date('2026-01-01T10:00:00.000Z');
    const email = 'user@example.com';
    const identifier = magicIdentifier(email);
    const first = generateMagicToken();
    const second = generateMagicToken();

    // Request 1 stores a live row; request 2 prunes only expired rows and adds
    // its own row, so both links coexist.
    const prune = expiredMagicTokenWhere(identifier, t0);
    const store: Row[] = [{ identifier, token: first.tokenHash, expires: magicTokenExpiry(t0) }].filter(
      (row) => !(row.identifier === prune.identifier && row.expires.getTime() < prune.expires.lt.getTime())
    );
    store.push({ identifier, token: second.tokenHash, expires: magicTokenExpiry(t0) });
    expect(store).toHaveLength(2);

    // Clicking the older email signs in once (consumes only its own token).
    const afterFirstClick = signIn(store, email, first.token, t0);
    expect(afterFirstClick).toHaveLength(1);
    expect(afterFirstClick[0].token).toBe(second.tokenHash);

    // The newer email's link still works afterwards.
    expect(signIn(afterFirstClick, email, second.token, t0)).toHaveLength(0);
  });

  it('rejects an expired token and prunes it on the next request', () => {
    const t0 = new Date('2026-01-01T10:00:00.000Z');
    const issued: Row = {
      identifier: magicIdentifier('user@example.com'),
      token: hashMagicToken('abc'),
      expires: magicTokenExpiry(t0),
    };
    const tLate = new Date(t0.getTime() + MAGIC_LINK_TTL_MS + 1);
    expect(signIn([issued], 'user@example.com', 'abc', tLate)).toEqual([issued]);
    // Requesting again at tLate prunes the expired row.
    expect(expiredMagicTokenWhere(magicIdentifier('user@example.com'), tLate)).toEqual({
      identifier: 'magic-link:user@example.com',
      expires: { lt: tLate },
    });
    const live = issued.expires.getTime() > tLate.getTime();
    expect(live).toBe(false);
  });

  it('consumes only the presented token so a second live link survives', () => {
    const t0 = new Date('2026-01-01T10:00:00.000Z');
    const a = { identifier: magicIdentifier('user@example.com'), token: hashMagicToken('A'.repeat(64)), expires: magicTokenExpiry(t0) };
    const b = { identifier: magicIdentifier('user@example.com'), token: hashMagicToken('B'.repeat(64)), expires: magicTokenExpiry(t0) };
    let rows: Row[] = [a, b];
    rows = signIn(rows, 'user@example.com', 'A'.repeat(64), t0);
    expect(rows).toHaveLength(1);
    expect(rows[0].token).toBe(b.token);
    // Reusing the consumed link does nothing.
    expect(signIn(rows, 'user@example.com', 'A'.repeat(64), t0)).toHaveLength(1);
    // The second link still works.
    expect(signIn(rows, 'user@example.com', 'B'.repeat(64), t0)).toHaveLength(0);
  });
});

describe('buildMagicLinkUrl', () => {
  const token = 'deadbeef'.repeat(8);

  it('builds the auth/magic URL with encoded params', () => {
    const url = buildMagicLinkUrl('http://localhost:9003', 'user@example.com', token);
    expect(url).toBe(
      `http://localhost:9003/auth/magic?email=user%40example.com&token=${token}`
    );
  });

  it('includes an encoded callbackUrl when given', () => {
    const url = buildMagicLinkUrl(
      'https://example.com',
      'a+b@example.com',
      'x&y=z',
      '/dashboard/settings?tab=profile'
    );
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('/auth/magic');
    expect(parsed.searchParams.get('email')).toBe('a+b@example.com');
    expect(parsed.searchParams.get('token')).toBe('x&y=z');
    expect(parsed.searchParams.get('callbackUrl')).toBe('/dashboard/settings?tab=profile');
    expect(url).not.toContain('a+b@');
    expect(url).not.toContain('tab=profile&');
  });

  it('omits callbackUrl when not provided', () => {
    const url = buildMagicLinkUrl('https://example.com', 'a@b.com', token);
    expect(url).not.toContain('callbackUrl=');
  });

  it('strips trailing slashes from the base URL', () => {
    expect(buildMagicLinkUrl('https://example.com/', 'a@b.com', token)).toBe(
      `https://example.com/auth/magic?email=a%40b.com&token=${token}`
    );
    expect(buildMagicLinkUrl('https://example.com///', 'a@b.com', token)).toBe(
      `https://example.com/auth/magic?email=a%40b.com&token=${token}`
    );
  });
});

describe('maskEmail', () => {
  it('keeps only the first character of the local part', () => {
    expect(maskEmail('sean@example.com')).toBe('s***@example.com');
  });

  it('falls back to a fixed mask for malformed input', () => {
    expect(maskEmail('not-an-email')).toBe('***');
    expect(maskEmail('@example.com')).toBe('***');
    expect(maskEmail('user@')).toBe('***');
  });
});
