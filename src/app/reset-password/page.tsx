import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordClient } from './reset-password-client';

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Choose a new password for your The Nairobi Tech Creative account.',
  robots: { index: false, follow: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[]; email?: string | string[] }>;
};

/**
 * Reads the reset link parameters on the server (Next 16 searchParams is a
 * Promise) and either renders the form or an invalid-link notice when the
 * token or email is missing.
 */
export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = typeof params.token === 'string' ? params.token : '';
  const email = typeof params.email === 'string' ? params.email : '';

  if (!token || !email) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 text-center sm:w-[350px]">
          <h1 className="text-2xl font-semibold tracking-tight">Invalid reset link</h1>
          <p className="text-sm text-muted-foreground">
            This password reset link is incomplete or invalid. Please request a new one.
          </p>
          <Link
            href="/forgot-password"
            className="text-sm underline underline-offset-4 hover:text-primary"
          >
            Request a new reset link
          </Link>
        </div>
      </div>
    );
  }

  return <ResetPasswordClient email={email} token={token} />;
}
