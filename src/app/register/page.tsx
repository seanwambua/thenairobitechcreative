import type { Metadata } from 'next';
import { RegisterClient } from './register-client';

export const metadata: Metadata = {
  title: 'Register',
  description: 'Request access to your account.',
  robots: { index: false, follow: false },
};

/**
 * Landing page of the emailed registration link (`/register?email=…`). The
 * email query parameter only prefills the form; nothing is trusted from it.
 */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawEmail = typeof params.email === 'string' ? params.email : '';

  return <RegisterClient initialEmail={rawEmail.trim().slice(0, 254)} />;
}
