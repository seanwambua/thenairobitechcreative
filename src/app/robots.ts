import { MetadataRoute } from 'next'

/**
 * Robots.txt Configuration
 * Directs search engine crawlers on which areas of the site to index.
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || 'https://nairobitechcreative.com'
  ).replace(/\/$/, '')

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard',    // Prevent indexing of the admin area
        '/api',          // Prevent indexing of internal API routes
        '/login',        // Authentication pages don't need indexing
        '/signup',
        '/register',     // Registration requests are reached from emailed links only
        '/auth/magic',   // One-time sign-in links must never be crawled
        '/unauthorized', // Prevent indexing of error pages
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
