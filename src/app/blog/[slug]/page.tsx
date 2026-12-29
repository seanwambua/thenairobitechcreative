import { getLikes, hasLiked } from '@/lib/actions/likes';
import { DbUninitializedError } from '@/lib/errors';
import { BlogPostClient, type CurrentUser } from './blog-post-client';
import type { Post } from '@prisma/client';
import type { CommentWithAuthor } from '@/components/comments';
import { DbUninitializedError as DbUninitializedErrorComponent } from '@/components/db-uninitialized-error';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import type { Metadata } from 'next';
import placeholderImages from '@/lib/placeholder-images.json';

const baseUrl = (
  process.env.NEXT_PUBLIC_APP_URL || 'https://nairobitechcreative.com'
).replace(/\/$/, '');

const siteName = 'The Nairobi Tech Creative';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const post = await prisma.post.findFirst({
      where: { slug, published: true, deletedAt: null },
      select: {
        slug: true,
        title: true,
        description: true,
        imageUrl: true,
        author: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!post) {
      return {
        title: 'Post Not Found',
        description:
          'The article you are looking for could not be found. Browse the blog for the latest insights from The Nairobi Tech Creative.',
        robots: { index: false, follow: true },
      };
    }

    const url = `/blog/${post.slug}`;
    const image = post.imageUrl || placeholderImages.logo.imageUrl;

    return {
      title: post.title,
      description: post.description,
      alternates: { canonical: url },
      authors: [{ name: post.author }],
      openGraph: {
        type: 'article',
        url,
        siteName,
        title: post.title,
        description: post.description,
        publishedTime: post.createdAt.toISOString(),
        modifiedTime: post.updatedAt.toISOString(),
        authors: [post.author],
        images: [{ url: image, alt: post.title }],
      },
      twitter: {
        card: 'summary_large_image',
        title: post.title,
        description: post.description,
        images: [image],
      },
    };
  } catch (error) {
    console.error('[SEO_BLOG_METADATA_ERROR]:', error);
    return {
      title: 'Blog Post',
      description:
        'Read the latest articles, insights, and stories from the tech world.',
      openGraph: {
        type: 'article',
        siteName,
        title: `Blog Post | ${siteName}`,
        description:
          'Read the latest articles, insights, and stories from the tech world.',
        images: [
          {
            url: placeholderImages.logo.imageUrl,
            alt: `${siteName} logo`,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: `Blog Post | ${siteName}`,
        description:
          'Read the latest articles, insights, and stories from the tech world.',
        images: [placeholderImages.logo.imageUrl],
      },
    };
  }
}

export const dynamic = 'force-dynamic';

async function getPageData(slug: string): Promise<{
  post: Post | null;
  comments: CommentWithAuthor[];
  likes: number;
  userHasLiked: boolean;
  currentUser: CurrentUser | null;
  error: Error | null;
}> {
  try {
    const session = await auth();
    
    // 1. Fetch Post first to get ID for subsequent parallel calls
    const post = await prisma.post.findFirst({
      where: { slug, published: true, deletedAt: null },
    });

    if (!post) {
      return {
        post: null,
        comments: [],
        likes: 0,
        userHasLiked: false,
        currentUser: null,
        error: null,
      };
    }

    // 2. Parallel fetch for related data
    const [comments, likes, userHasLiked, currentUser] = await Promise.all([
      prisma.comment.findMany({
        where: { postId: post.id },
        // Never expose hashedPassword on a public page: select only public author fields
        include: { user: { select: { id: true, name: true, image: true } } },
        orderBy: { createdAt: 'desc' }
      }) as Promise<CommentWithAuthor[]>,
      getLikes(post.id),
      hasLiked(post.id),
      session?.user?.id
        ? prisma.user.findUnique({
            where: { id: session.user.id },
            select: { id: true, name: true, email: true, image: true },
          })
        : Promise.resolve(null)
    ]);

    return { 
      post, 
      comments, 
      likes, 
      userHasLiked, 
      currentUser,
      error: null 
    };

  } catch (error) {
    console.error('[QA Database Error]:', error);

    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorCode = (error as any)?.code;

    // Handle uninitialized database (Infrastructure check)
    if (errorMessage.includes('no such table') || errorCode === 'P2021') {
      return {
        post: null,
        comments: [],
        likes: 0,
        userHasLiked: false,
        currentUser: null,
        error: new DbUninitializedError(),
      };
    }

    return {
      post: null,
      comments: [],
      likes: 0,
      userHasLiked: false,
      currentUser: null,
      error: error instanceof Error ? error : new Error('An unexpected error occurred.'),
    };
  }
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;

  const { post, comments, likes, userHasLiked, currentUser, error } = await getPageData(slug);

  // QA Check: Priority error handling for Infrastructure state
  if (error instanceof DbUninitializedError) {
    return <DbUninitializedErrorComponent />;
  }

  if (error) {
    return (
      <BlogPostClient
        postData={null}
        comments={[]}
        likes={0}
        userHasLiked={false}
        currentUser={null}
        error={error}
      />
    );
  }

  if (!post) {
    notFound();
  }

  const postUrl = `${baseUrl}/blog/${post.slug}`;
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
    headline: post.title,
    description: post.description,
    image: [post.imageUrl || placeholderImages.logo.imageUrl],
    datePublished: post.createdAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { '@type': 'Person', name: post.author },
    publisher: {
      '@type': 'Organization',
      name: siteName,
      logo: {
        '@type': 'ImageObject',
        url: placeholderImages.logo.imageUrl,
      },
    },
  };
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${baseUrl}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <BlogPostClient
        postData={post}
        comments={comments}
        likes={likes}
        userHasLiked={userHasLiked}
        currentUser={currentUser}
        error={null}
      />
    </>
  );
}
