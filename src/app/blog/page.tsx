import { BlogClient } from './blog-client';
import { DbUninitializedError as DbUninitializedErrorComponent } from '@/components/db-uninitialized-error';
import { getPostSummaries } from '@/lib/actions/posts';
import  { PostSummary } from '@/lib/definitions';
import { DbUninitializedError } from '@/lib/errors';
import placeholderImages from '@/lib/placeholder-images.json';
import type { Metadata } from 'next';

const siteName = 'The Nairobi Tech Creative';

const pageTitle = 'Blog';

const pageDescription =
  'Explore our latest articles, insights, and stories from the tech world.';

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: '/blog' },
  openGraph: {
    type: 'website',
    url: '/blog',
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

async function getPageData(): Promise<{
  posts: PostSummary[] | null;
  error: Error | null;
}> {
  try {
    const posts = await getPostSummaries();
    return { posts, error: null };
  } catch (error: any) {
    const message: string = error?.message ?? '';
    if (
      error?.code === 'P2021' ||
      message.includes('no such table') ||
      message.includes('does not exist')
    ) {
      return {
        posts: null,
        error: new DbUninitializedError(),
      };
    }
    return { posts: null, error: error as Error };
  }
}

export default async function BlogPage() {
  const { posts, error } = await getPageData();

  if (error instanceof DbUninitializedError) {
    return <DbUninitializedErrorComponent />;
  }

  return <BlogClient posts={posts} error={error} />;
}
