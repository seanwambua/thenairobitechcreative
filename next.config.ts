import type { NextConfig } from 'next';

const isProduction = process.env.NODE_ENV === 'production';

/**
 * Content-Security-Policy (shipped as `Content-Security-Policy-Report-Only`).
 *
 * Why Report-Only: Next.js streams inline hydration scripts and next-themes
 * injects an inline <script> in <head>. A strict nonce-based CSP requires
 * per-request nonces in proxy.ts plus fully dynamic rendering, which would
 * disable static optimisation for the whole site. Until that trade-off is
 * evaluated in a live environment, the policy is reported (browser console
 * only) instead of enforced so it cannot break pages. Flip the header key to
 * `Content-Security-Policy` once the report shows no violations.
 */
const cspDirectives = [
  "default-src 'self'",
  // 'unsafe-inline' is required for Next.js inline hydration scripts and
  // next-themes; 'unsafe-eval' and ws: are dev-only (React Refresh / HMR).
  `script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com${isProduction ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  'img-src \'self\' data: blob: https://res.cloudinary.com https://placehold.co https://images.unsplash.com https://picsum.photos https://zohobookings.com',
  // next/font self-hosts Google Fonts at build time, so no external font host.
  "font-src 'self' data:",
  `connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com${isProduction ? '' : ' ws: wss: http://localhost:9003 http://127.0.0.1:9003'}`,
  "frame-src 'self' https://nairobitechcreative.zohobookings.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const securityHeaders: { key: string; value: string }[] = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // No page embeds this site in an iframe (verified: no <iframe> in src).
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
  { key: 'Content-Security-Policy-Report-Only', value: cspDirectives },
  // HSTS only in production: sending it from http://localhost in dev would
  // pin localhost to HTTPS in the browser and break dev logins.
  ...(isProduction
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
];

/**
 * @type {import('next').NextConfig}
 */
const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ['http://localhost:9003', 'http://127.0.0.1:9003'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'zohobookings.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  async headers() {
    return [
      {
        // Apply to every route: pages, API handlers and static assets.
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
