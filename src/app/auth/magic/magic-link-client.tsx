'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

/**
 * Exchanges the one-time token from the emailed link for a session.
 *
 * Runs once on mount: `signIn('magic-link', …)` with `redirect: false` so the
 * result can be handled here; on success the user is sent on to their
 * callback destination, on any failure (or missing params) a generic invalid
 * state is shown without revealing why.
 */
export function MagicLinkClient({
  email,
  token,
  callbackUrl,
}: {
  email: string;
  token: string;
  callbackUrl: string;
}) {
  // Missing params can never succeed: render the invalid state straight away.
  const [status, setStatus] = useState<'pending' | 'invalid'>(
    email && token ? 'pending' : 'invalid'
  );
  const router = useRouter();
  const attempted = useRef(false);

  useEffect(() => {
    // React StrictMode runs effects twice in development; the token is
    // single-use, so only the first attempt may hit the server.
    if (attempted.current) return;
    attempted.current = true;

    if (!email || !token) return;

    let cancelled = false;

    async function completeSignIn() {
      try {
        const result = await signIn('magic-link', {
          email,
          token,
          redirect: false,
        });

        if (cancelled) return;

        if (!result?.ok || result.error) {
          setStatus('invalid');
          return;
        }

        router.replace(callbackUrl || '/dashboard');
        router.refresh();
      } catch {
        if (!cancelled) setStatus('invalid');
      }
    }

    void completeSignIn();

    return () => {
      cancelled = true;
    };
  }, [email, token, callbackUrl, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="space-y-2 text-center">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Sign in
          </CardTitle>
          <CardDescription>
            {status === 'pending'
              ? 'One moment while we verify your link.'
              : 'This link can only be used once.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-center">
          {status === 'pending' ? (
            <p role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Signing you in…
            </p>
          ) : (
            <>
              <p role="alert" className="text-sm text-muted-foreground">
                This sign-in link is invalid or has expired.
              </p>
              <Button asChild className="w-full">
                <Link href="/login">Back to sign in</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
