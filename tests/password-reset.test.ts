import { describe, expect, it } from 'vitest';

import {
  RESET_TOKEN_TTL_MS,
  buildResetUrl,
  generateResetToken,
  hashResetToken,
  resetTokenExpiry,
} from '@/lib/password-reset';
import { maskEmail } from '@/lib/email';

describe('generateResetToken', () => {
  it('returns a 64-character lowercase hex token', () => {
    const { token } = generateResetToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
  });

  it('returns the sha256 hash of the token alongside it', () => {
    const { token, tokenHash } = generateResetToken();
    expect(tokenHash).toBe(hashResetToken(token));
    expect(tokenHash).not.toBe(token);
  });

  it('generates a different token every call', () => {
    expect(generateResetToken().token).not.toBe(generateResetToken().token);
  });
});

describe('hashResetToken', () => {
  it('is deterministic and returns 64 hex characters', () => {
    const token = 'a'.repeat(64);
    const first = hashResetToken(token);
    expect(first).toBe(hashResetToken(token));
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it('matches the known sha256 digest for a fixed input', () => {
    // sha256("abc")
    expect(hashResetToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });

  it('differs from the raw token', () => {
    const { token } = generateResetToken();
    expect(hashResetToken(token)).not.toBe(token);
  });
});

describe('resetTokenExpiry', () => {
  it('uses a one-hour TTL', () => {
    expect(RESET_TOKEN_TTL_MS).toBe(60 * 60 * 1000);
  });

  it('adds the TTL to the supplied time', () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    const expiry = resetTokenExpiry(now);
    expect(expiry.getTime() - now.getTime()).toBe(RESET_TOKEN_TTL_MS);
    expect(expiry.toISOString()).toBe('2026-01-01T01:00:00.000Z');
  });

  it('defaults to the current time', () => {
    const before = Date.now();
    const expiry = resetTokenExpiry();
    expect(expiry.getTime()).toBeGreaterThanOrEqual(before + RESET_TOKEN_TTL_MS);
    expect(expiry.getTime()).toBeLessThanOrEqual(Date.now() + RESET_TOKEN_TTL_MS);
  });
});

describe('buildResetUrl', () => {
  const token = 'deadbeef'.repeat(8);

  it('builds the reset-password URL with encoded params', () => {
    const url = buildResetUrl('http://localhost:9003', 'user@example.com', token);
    expect(url).toBe(
      `http://localhost:9003/reset-password?token=${token}&email=user%40example.com`
    );
  });

  it('encodes reserved characters in the email and token', () => {
    const url = buildResetUrl('https://example.com', 'a+b@example.com', 'x&y=z');
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('/reset-password');
    expect(parsed.searchParams.get('email')).toBe('a+b@example.com');
    expect(parsed.searchParams.get('token')).toBe('x&y=z');
    expect(url).not.toContain('a+b@');
  });

  it('strips trailing slashes from the base URL', () => {
    expect(buildResetUrl('https://example.com/', 'a@b.com', token)).toBe(
      `https://example.com/reset-password?token=${token}&email=a%40b.com`
    );
    expect(buildResetUrl('https://example.com///', 'a@b.com', token)).toBe(
      `https://example.com/reset-password?token=${token}&email=a%40b.com`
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
