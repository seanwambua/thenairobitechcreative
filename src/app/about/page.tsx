
import { Cta } from '@/components/cta';
import { AboutContent } from '@/components/about-content';
import { getSettings } from '@/lib/actions/settings';
import { DbUninitializedError as DbUninitializedErrorComponent } from '@/components/db-uninitialized-error';
import placeholderImages from '@/lib/placeholder-images.json';
import { DbUninitializedError } from '@/lib/errors';
import type { Metadata } from 'next';

const siteName = 'The Nairobi Tech Creative';

const pageTitle = 'About Us';

const pageDescription =
  'Our mission, vision and values — digital products and systems built for founders and SMEs, aligned with each client’s goals.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: '/about' },
  openGraph: {
    type: 'website',
    url: '/about',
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

type Settings = {
  founderImage: string | null;
  founderName: string | null;
  founderMessage: string | null;
  logo: string | null;
  aboutSkylineImage: string | null;
  aboutWhyImage: string | null;
};

async function getPageData(): Promise<{
  settings: Settings | null;
  error: Error | null;
}> {
  try {
    const settingsData = await getSettings([
      'founderImage',
      'founderName',
      'founderMessage',
      'logo',
      'aboutSkylineImage',
      'aboutWhyImage',
    ]);
    const settings: Settings = {
      founderImage: settingsData.founderImage,
      founderName: settingsData.founderName,
      founderMessage: settingsData.founderMessage,
      logo: settingsData.logo,
      aboutSkylineImage: settingsData.aboutSkylineImage,
      aboutWhyImage: settingsData.aboutWhyImage,
    };
    return { settings, error: null };
  } catch (error: any) {
    const message: string = error?.message ?? '';
    if (
      error?.code === 'P2021' ||
      message.includes('no such table') ||
      message.includes('does not exist')
    ) {
      return { settings: null, error: new DbUninitializedError() };
    }
    throw error;
  }
}

/**
 * About page (server component): loads the founder copy + photo from settings
 * (falling back to a DB-uninitialized notice) and renders the about content
 * sections followed by the call to action.
 */
export default async function AboutPage() {
  const { settings, error } = await getPageData();

  if (error instanceof DbUninitializedError) {
    return <DbUninitializedErrorComponent />;
  }

  const logoUrl = settings?.logo ?? null;

  return (
    <>
      <AboutContent
        founderName={settings?.founderName ?? null}
        founderMessage={settings?.founderMessage ?? null}
        founderImage={settings?.founderImage ?? null}
        aboutSkylineImage={settings?.aboutSkylineImage ?? null}
        aboutWhyImage={settings?.aboutWhyImage ?? null}
      />
      <Cta logoUrl={logoUrl} />
    </>
  );
}
