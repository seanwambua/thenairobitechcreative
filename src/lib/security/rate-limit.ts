/**
 * Dependency-free, in-memory fixed-window rate limiter.
 *
 * NOTE: buckets live in the Node process memory. On serverless/multi-instance
 * deployments (e.g. Vercel), each instance keeps its own counters, so limits
 * are advisory rather than global. Use a shared store (Redis / Upstash) if a
 * hard, cluster-wide limit is required.
 */
import { headers } from 'next/headers';

/** Per-bucket ceiling and window length used by the rate limiter. */
export type RateLimitOptions = {
  /** Maximum number of requests allowed per window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
};

/**
 * Outcome of a rate-limit check: `allowed: true` carries the remaining quota and
 * window reset time, `allowed: false` carries how long to wait.
 */
export type RateLimitResult =
  | { allowed: true; remaining: number; resetAt: number }
  | { allowed: false; retryAfterSeconds: number };

type Bucket = { count: number; resetAt: number };

/** Hard cap so a flood of distinct IPs cannot grow the Map without bound. */
const MAX_BUCKETS = 5_000;

const buckets = new Map<string, Bucket>();

function makeRoom(now: number): void {
  // Drop expired buckets first.
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Still full: evict the oldest entries (Map iterates in insertion order).
  while (buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next();
    if (oldest.done) break;
    buckets.delete(oldest.value);
  }
}

/**
 * Consumes one request from `key`'s fixed window, creating the bucket if needed.
 * @param key - bucket identifier (scope plus client IP).
 * @param options - `limit` requests per `windowMs`.
 * @returns allowed/remaining/resetAt, or retryAfterSeconds once the limit is hit.
 */
export function rateLimit(
  key: string,
  { limit, windowMs }: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    if (!existing && buckets.size >= MAX_BUCKETS) makeRoom(now);
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

/** Tuned presets used by the public write paths. */
export const RATE_LIMITS = {
  /** Public writes: comments, likes, feedback, quotation enquiries. */
  publicWrite: { limit: 10, windowMs: 60_000 },
  /** Admin-only media uploads (per IP). */
  upload: { limit: 20, windowMs: 60_000 },
  /** Self-service signup is tighter to prevent account spam. */
  signup: { limit: 5, windowMs: 10 * 60_000 },
  /** Password-confirmation re-auth (e.g. account self-deletion). */
  confirmPassword: { limit: 5, windowMs: 10 * 60_000 },
} as const satisfies Record<string, RateLimitOptions>;

/**
 * Best-effort client IP from proxy headers. `x-forwarded-for` is only
 * trustworthy when the app sits behind a proxy that overwrites it (Vercel,
 * Cloudflare, nginx with real_ip); direct connections can spoof it.
 */
export function getClientIpFromHeaders(requestHeaders: Headers): string {
  const forwarded = requestHeaders.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = requestHeaders.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  const vercelIp = requestHeaders.get('x-vercel-forwarded-for')?.trim();
  if (vercelIp) return vercelIp.slice(0, 64);
  return 'unknown';
}

/** Client IP inside a Server Action (reads the incoming request headers). */
export async function getClientIp(): Promise<string> {
  try {
    return getClientIpFromHeaders(await headers());
  } catch {
    return 'unknown';
  }
}

/** Rate-limit helper for Server Actions, keyed by client IP. */
export async function rateLimitByClientIp(
  scope: string,
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const ip = await getClientIp();
  return rateLimit(`${scope}:${ip}`, options);
}

/** Rate-limit helper for Route Handlers, keyed by client IP. */
export function rateLimitRequest(
  request: Request,
  scope: string,
  options: RateLimitOptions
): RateLimitResult {
  const ip = getClientIpFromHeaders(request.headers);
  return rateLimit(`${scope}:${ip}`, options);
}
