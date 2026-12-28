import { describe, expect, it } from 'vitest';

import {
  MAGIC_LINK_TTL_MS,
  buildMagicLinkUrl,
  generateMagicToken,
  hashMagicToken,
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
