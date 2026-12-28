'use client';

import React, { Suspense } from 'react';
import { LoginClient } from '@/app/login/login-client';

export default function LoginPageClient() {
  return (
    <Suspense fallback={null}>
      <LoginClient />
    </Suspense>
  );
}
