import { Cta } from '@/components/cta';
import { PricingClient } from './pricing-client';
import { DbUninitializedError as DbUninitializedErrorComponent } from '@/components/db-uninitialized-error';
import { getSetting } from '@/lib/actions/settings';
import { DbUninitializedError } from '@/lib/errors';
import placeholderImages from '@/lib/placeholder-images.json';
import type { Metadata } from 'next';

const siteName = 'The Nairobi Tech Creative';

const pageTitle = 'Pricing';

const pageDescription =
  'Choose the plan that best fits your project needs. Book a Business Strategy and Tech Consultation session with The Nairobi Tech Creative, remote or in-person.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: '/pricing' },
  openGraph: {
    type: 'website',
    url: '/pricing',
    siteName,
    title: `${pageTitle} | ${siteName}`,
    description: pageDescription,
    images: [
      {
        url: placeholderImages.logo.imageUrl,
        alt: `${siteName} logo`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${pageTitle} | ${siteName}`,
    description: pageDescription,
    images: [placeholderImages.logo.imageUrl],
  },
};

async function getPageData() {
  try {
    const logoUrl = await getSetting('logo');
    return { logoUrl, error: null };
  } catch (error: any) {
    const message: string = error?.message ?? '';
    if (
      error?.code === 'P2021' ||
      message.includes('no such table') ||
      message.includes('does not exist')
    ) {
      return { logoUrl: null, error: new DbUninitializedError() };
    }
    throw error;
  }
}

export default async function PricingPage() {
  const { logoUrl, error } = await getPageData();

  if (error instanceof DbUninitializedError) {
    return <DbUninitializedErrorComponent />;
  }

  return (
    <>
      <PricingClient logoUrl={logoUrl} />
      <Cta logoUrl={logoUrl} />
    </>
  );
}
