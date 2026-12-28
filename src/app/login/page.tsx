import React from 'react';
import LoginPageClient from './login-page-client';

/**
 * `/login` route — wraps the client sign-in form so the search-param reading
 * (`callbackUrl`) is isolated in a Suspense boundary.
 */
export default function LoginPage() {
  return <LoginPageClient />;
}
