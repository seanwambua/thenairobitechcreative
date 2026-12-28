import { NextResponse } from 'next/server';

/**
 * Same-origin check for cookie-authenticated, state-changing Route Handlers.
 *
 * Server Actions get a built-in Origin/Host check from Next.js; Route Handlers
 * do not, and the session cookie is sent automatically (SameSite=Lax still
 * allows top-level and some sub-resource POSTs), so mutating handlers must
 * verify the Origin (or, as a fallback, Referer) themselves.
 *
 * Rules:
 *  - `Origin` header present: its host must equal the request host.
 *  - `Origin` absent: fall back to `Referer`'s host.
 *  - Neither present, or an unparseable/`null` origin: reject.
 *  - `Sec-Fetch-Site` (when sent by the browser) must be `same-origin` or `none`.
 */
export function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }

  let candidate: string | null = request.headers.get('origin');
  if (!candidate) {
    const referer = request.headers.get('referer');
    if (referer) {
      try {
        candidate = new URL(referer).origin;
      } catch {
        return false;
      }
    }
  }
  if (!candidate || candidate === 'null') return false;

  let sourceHost: string;
  try {
    sourceHost = new URL(candidate).host;
  } catch {
    return false;
  }

  // Behind a proxy the public host is in x-forwarded-host (comma-separated).
  const forwardedHost = request.headers.get('x-forwarded-host');
  const host =
    forwardedHost?.split(',')[0]?.trim() || request.headers.get('host');
  if (!host) return false;

  return sourceHost.toLowerCase() === host.toLowerCase();
}

/**
 * Returns a 403 JSON response when the request is cross-origin, or `null` when
 * it is safe to continue. Call this at the top of every mutating handler.
 */
export function rejectCrossOriginRequest(request: Request): NextResponse | null {
  if (isSameOriginRequest(request)) return null;
  return NextResponse.json(
    { error: 'Forbidden: cross-origin request', code: 'CROSS_ORIGIN_FORBIDDEN' },
    { status: 403 }
  );
}
