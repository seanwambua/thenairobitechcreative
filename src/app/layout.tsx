import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';
import { cn } from '@/lib/utils';
import { Providers } from '@/components/providers';
import { auth } from '@/lib/auth';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { getSetting } from '../lib/actions/settings';
import { WhatsAppFAB } from '@/components/whatsapp-fab';
import { logo } from '@/lib/placeholder-images.json';

import { Analytics } from "@vercel/analytics/next"


const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '600', '800'],
  variable: '--font-poppins',
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
  'https://nairobitechcreative.com';

const siteName = 'The Nairobi Tech Creative';

const siteDescription =
  'African solutions, global markets. The Nairobi Tech Creative is a Nairobi software studio delivering tech consulting, product development, DevOps and business systems that empower businesses and communities across the continent and beyond.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: `${siteName} | African Solutions, Global Markets`,
    template: `%s | ${siteName}`,
  },
  description: siteDescription,
  keywords: [
    'The Nairobi Tech Creative',
    'software development Nairobi',
    'tech consulting Kenya',
    'startup coaching Nairobi',
    'product development',
    'DevOps and infrastructure',
    'business process development',
  ],
  authors: [{ name: siteName, url: siteUrl }],
  creator: siteName,
  publisher: siteName,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName,
    title: `${siteName} | African Solutions, Global Markets`,
    description: siteDescription,
    images: [
      {
        url: logo.imageUrl,
        alt: `${siteName} logo`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteName} | African Solutions, Global Markets`,
    description: siteDescription,
    images: [logo.imageUrl],
  },
  icons: {
    icon: [
      { url: logo.imageUrl, type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/favicon.ico',
    apple: logo.imageUrl,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  const logoUrl = await getSetting('logo');
  const phoneNumber = process.env.WHATSAPP_PHONE_NUMBER ?? ''

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn('font-body antialiased', poppins.variable)}>
        <Providers
          session={session}
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        > 
          <Analytics/>
          <div className="flex min-h-screen flex-col bg-background">
            <Header logoUrl={logoUrl} />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <WhatsAppFAB phoneNumber={phoneNumber} />
          <Toaster position="top-right" />
          </Providers>
      </body>
    </html>
  );
}
