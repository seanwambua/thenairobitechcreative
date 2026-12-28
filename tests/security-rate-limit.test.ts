import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  RATE_LIMITS,
  getClientIpFromHeaders,
  rateLimit,
  rateLimitRequest,
} from '@/lib/security/rate-limit';

const START = new Date('2026-01-01T00:00:00.000Z').getTime();

/** The limiter keeps buckets in module state, so every test uses fresh keys. */
let keyCounter = 0;
function freshKey(prefix: string): string {
  keyCounter += 1;
  return `${prefix}:${keyCounter}`;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(START);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('rateLimit', () => {
  it('allows up to the limit within a window, then blocks', () => {
    const key = freshKey('limited');
    const options = { limit: 3, windowMs: 1000 };

    expect(rateLimit(key, options)).toEqual({
      allowed: true,
      remaining: 2,
      resetAt: START + 1000,
    });
    expect(rateLimit(key, options)).toEqual({
      allowed: true,
      remaining: 1,
      resetAt: START + 1000,
    });
    expect(rateLimit(key, options)).toEqual({
      allowed: true,
      remaining: 0,
      resetAt: START + 1000,
    });
    expect(rateLimit(key, options)).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    });
  });

  it('keeps blocking until the window expires, then resets', () => {
    const key = freshKey('expiry');
    const options = { limit: 2, windowMs: 1000 };

    rateLimit(key, options);
    rateLimit(key, options);
    expect(rateLimit(key, options).allowed).toBe(false);

    vi.advanceTimersByTime(999);
    expect(rateLimit(key, options).allowed).toBe(false);

    vi.advanceTimersByTime(1);
    expect(rateLimit(key, options)).toEqual({
      allowed: true,
      remaining: 1,
      resetAt: START + 2000,
    });
  });

  it('starts a new window at the exact reset boundary', () => {
    const key = freshKey('boundary');
    const options = { limit: 1, windowMs: 500 };

    expect(rateLimit(key, options).allowed).toBe(true);
    expect(rateLimit(key, options).allowed).toBe(false);

    vi.advanceTimersByTime(500);
    expect(rateLimit(key, options)).toEqual({
      allowed: true,
      remaining: 0,
      resetAt: START + 1000,
    });
  });

  it('tracks different keys independently', () => {
    const a = freshKey('ip-a');
    const b = freshKey('ip-b');
    const options = { limit: 1, windowMs: 1000 };

    expect(rateLimit(a, options).allowed).toBe(true);
    expect(rateLimit(a, options).allowed).toBe(false);
    expect(rateLimit(b, options).allowed).toBe(true);
    expect(rateLimit(b, options).allowed).toBe(false);
  });

  it('reports retryAfterSeconds rounded up from the remaining window', () => {
    const key = freshKey('retry');
    const options = { limit: 1, windowMs: 1500 };

    rateLimit(key, options);
    expect(rateLimit(key, options)).toEqual({
      allowed: false,
      retryAfterSeconds: 2,
    });

    vi.advanceTimersByTime(800);
    expect(rateLimit(key, options)).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    });
  });

  it('never returns a negative remaining count', () => {
    const key = freshKey('remaining');
    const options = { limit: 1, windowMs: 1000 };

    const first = rateLimit(key, options);
    expect(first.allowed).toBe(true);
    if (first.allowed) {
      expect(first.remaining).toBe(0);
    }
  });
});

describe('getClientIpFromHeaders', () => {
  it('uses the first x-forwarded-for entry', () => {
    const headers = new Headers({
      'x-forwarded-for': ' 203.0.113.9 , 10.0.0.1, 10.0.0.2',
      'x-real-ip': '198.51.100.7',
    });

    expect(getClientIpFromHeaders(headers)).toBe('203.0.113.9');
  });

  it('falls back to x-real-ip, then x-vercel-forwarded-for', () => {
    expect(
      getClientIpFromHeaders(new Headers({ 'x-real-ip': ' 198.51.100.7 ' }))
    ).toBe('198.51.100.7');
    expect(
      getClientIpFromHeaders(
        new Headers({ 'x-vercel-forwarded-for': '192.0.2.5' })
      )
    ).toBe('192.0.2.5');
  });

  it('returns "unknown" when no IP header is present', () => {
    expect(getClientIpFromHeaders(new Headers())).toBe('unknown');
    expect(
      getClientIpFromHeaders(new Headers({ 'x-forwarded-for': '   ' }))
    ).toBe('unknown');
  });

  it('truncates oversized header values to 64 characters', () => {
    const longIp = 'a'.repeat(80);

    expect(
      getClientIpFromHeaders(new Headers({ 'x-forwarded-for': longIp }))
    ).toBe('a'.repeat(64));
  });
});

describe('rateLimitRequest', () => {
  it('keys requests by scope and client IP', () => {
    const scope = `test-${freshKey('scope')}`;
    const options = { limit: 1, windowMs: 60_000 };
    const requestA = new Request('https://techcreative.example/api/comments', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.1' },
    });
    const requestB = new Request('https://techcreative.example/api/comments', {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.2' },
    });

    expect(rateLimitRequest(requestA, scope, options).allowed).toBe(true);
    expect(rateLimitRequest(requestA, scope, options).allowed).toBe(false);
    expect(rateLimitRequest(requestB, scope, options).allowed).toBe(true);
  });
});

describe('RATE_LIMITS', () => {
  it('defines positive limit and window for every preset', () => {
    for (const preset of Object.values(RATE_LIMITS)) {
      expect(preset.limit).toBeGreaterThan(0);
      expect(preset.windowMs).toBeGreaterThan(0);
    }

    expect(RATE_LIMITS.publicWrite).toEqual({ limit: 10, windowMs: 60_000 });
    expect(RATE_LIMITS.signup).toEqual({ limit: 5, windowMs: 600_000 });
  });
});
