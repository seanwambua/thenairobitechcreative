import prisma from '@/lib/prisma';

/**
 * Pings the database and reports a redacted status for the admin troubleshooting page.
 * @returns `{ status, message, error }`, where `error` is only a machine code (e.g. P1001).
 */
export async function checkDatabaseConnection() {
  try {
    await prisma.$connect();
    return {
      status: 'ok',
      message: 'Database connection successful.',
      error: '',
    };
  } catch (error) {
    // Redacted: surface only the machine error code (e.g. P1001), never the
    // raw driver message which can embed host/credential details from
    // DATABASE_URL. The result is rendered in the admin troubleshooting page.
    const code = (error as { code?: unknown }).code;
    return {
      status: 'error',
      message: 'Database connection failed.',
      error: typeof code === 'string' ? code : 'DB_CONNECTION_ERROR',
    };
  } finally {
    await prisma.$disconnect();
  }
}

/**
 * Collects runtime versions and the configured public URL for the system info panel.
 * @returns the Node version, Next.js version and `NEXT_PUBLIC_APP_URL`.
 */
export async function getSystemInfo() {
  const nodeVersion = process.version;
  const nextVersion = require('next/package.json').version;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'Not set';

  return {
    nodeVersion,
    nextVersion,
    appUrl,
  };
}
