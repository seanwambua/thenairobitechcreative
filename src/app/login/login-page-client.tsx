'use client';

import React, { Suspense } from 'react';
import { LoginClient } from '@/app/login/login-client';

/**
 * Client boundary for the login route: renders the magic-link request form
 * inside `<Suspense>` because it reads `useSearchParams`.
 */
export default function LoginPageClient() {
  return (
    <Suspense fallback={null}>
      <LoginClient />
    </Suspense>
  );
}
