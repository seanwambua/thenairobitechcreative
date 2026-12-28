import type { Metadata } from 'next';
import ServicesClient from './services-client';
import placeholderImages from '@/lib/placeholder-images.json';

const siteName = 'The Nairobi Tech Creative';

const pageTitle = 'Services';

const pageDescription =
  'Business strategy and tech consulting, product development, DevOps and infrastructure, business process development, financial structure and technical support for founders and SMEs.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: '/services' },
  openGraph: {
    type: 'website',
    url: '/services',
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

export default function ServicesPage() {
  return (
    <>
      <h1 className="sr-only">Our Services</h1>
      <ServicesClient />
    </>
  );
}
