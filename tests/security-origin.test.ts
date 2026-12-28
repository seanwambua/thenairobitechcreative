import { describe, expect, it } from 'vitest';

import {
  isSameOriginRequest,
  rejectCrossOriginRequest,
} from '@/lib/security/origin';

const HOST = 'techcreative.example';

function buildRequest(headers: Record<string, string>, path = '/api/posts') {
  return new Request(`https://${HOST}${path}`, { method: 'POST', headers });
}

describe('isSameOriginRequest', () => {
  it('accepts a request whose Origin matches the Host header', () => {
    const request = buildRequest({
      host: HOST,
      origin: `https://${HOST}`,
    });

    expect(isSameOriginRequest(request)).toBe(true);
  });

  it('rejects a cross-origin Origin', () => {
    const request = buildRequest({
      host: HOST,
      origin: 'https://evil.example',
    });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('rejects a request with neither Origin nor Referer', () => {
    const request = buildRequest({ host: HOST });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('rejects an opaque "null" Origin', () => {
    const request = buildRequest({ host: HOST, origin: 'null' });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('rejects a malformed Origin', () => {
    const request = buildRequest({ host: HOST, origin: 'not a url' });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('rejects when there is no Host header at all', () => {
    const request = buildRequest({ origin: `https://${HOST}` });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('falls back to the Referer host when Origin is absent', () => {
    const sameHost = buildRequest({
      host: HOST,
      referer: `https://${HOST}/dashboard/posts`,
    });
    const otherHost = buildRequest({
      host: HOST,
      referer: 'https://evil.example/steal',
    });

    expect(isSameOriginRequest(sameHost)).toBe(true);
    expect(isSameOriginRequest(otherHost)).toBe(false);
  });

  it('rejects an unparseable Referer', () => {
    const request = buildRequest({ host: HOST, referer: 'http://[bad' });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('ignores Referer when Origin is present', () => {
    const request = buildRequest({
      host: HOST,
      origin: 'https://evil.example',
      referer: `https://${HOST}/page`,
    });

    expect(isSameOriginRequest(request)).toBe(false);
  });

  it('compares hosts case-insensitively', () => {
    const request = buildRequest({
      host: HOST.toUpperCase(),
      origin: `https://${HOST}`,
    });

    expect(isSameOriginRequest(request)).toBe(true);
  });

  it('prefers the first x-forwarded-host entry over Host', () => {
    const fromProxy = buildRequest({
      host: 'internal:3000',
      'x-forwarded-host': `${HOST}, proxy.internal`,
      origin: `https://${HOST}`,
    });
    const mismatched = buildRequest({
      host: HOST,
      'x-forwarded-host': 'public.example, proxy.internal',
      origin: `https://${HOST}`,
    });

    expect(isSameOriginRequest(fromProxy)).toBe(true);
    expect(isSameOriginRequest(mismatched)).toBe(false);
  });

  it('honours Sec-Fetch-Site', () => {
    const sameOrigin = buildRequest({
      host: HOST,
      origin: `https://${HOST}`,
      'sec-fetch-site': 'same-origin',
    });
    const direct = buildRequest({
      host: HOST,
      origin: `https://${HOST}`,
      'sec-fetch-site': 'none',
    });
    const crossSite = buildRequest({
      host: HOST,
      origin: `https://${HOST}`,
      'sec-fetch-site': 'cross-site',
    });

    expect(isSameOriginRequest(sameOrigin)).toBe(true);
    expect(isSameOriginRequest(direct)).toBe(true);
    expect(isSameOriginRequest(crossSite)).toBe(false);
  });
});

describe('rejectCrossOriginRequest', () => {
  it('returns null for a same-origin request', () => {
    const request = buildRequest({ host: HOST, origin: `https://${HOST}` });

    expect(rejectCrossOriginRequest(request)).toBeNull();
  });

  it('returns a 403 JSON response for a cross-origin request', async () => {
    const request = buildRequest({
      host: HOST,
      origin: 'https://evil.example',
    });

    const response = rejectCrossOriginRequest(request);

    expect(response).not.toBeNull();
    expect(response?.status).toBe(403);
    await expect(response?.json()).resolves.toEqual({
      error: 'Forbidden: cross-origin request',
      code: 'CROSS_ORIGIN_FORBIDDEN',
    });
  });
});
