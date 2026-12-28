import type { Metadata } from 'next';
import { MagicLinkClient } from './magic-link-client';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Complete sign-in with your one-time email link.',
  robots: { index: false, follow: false },
};

/**
 * Target of the emailed sign-in link. The token is exchanged for a session on
 * the client via the `magic-link` credentials provider; the query parameters
 * are only read here and passed down as props.
 */
export default async function MagicLinkPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pick = (value: string | string[] | undefined): string =>
    typeof value === 'string' ? value : '';

  const email = pick(params.email);
  const token = pick(params.token);
  const rawCallbackUrl = pick(params.callbackUrl);
  const callbackUrl =
    rawCallbackUrl.startsWith('/') &&
    !rawCallbackUrl.startsWith('//') &&
    !rawCallbackUrl.startsWith('/\\')
      ? rawCallbackUrl
      : '/dashboard';

  return (
    <MagicLinkClient email={email} token={token} callbackUrl={callbackUrl} />
  );
}
