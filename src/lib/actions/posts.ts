'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { PostSchema, PostInputSchema } from '@/lib/schemas';
import type { Post } from '@prisma/client';
import  { PostSummary } from '@/lib/definitions';
import placeholderImages from '@/lib/placeholder-images.json';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';

/**
 * Lists all posts newest-first, including full body content. Public read.
 */
export async function getPosts(): Promise<Post[]> {
  const results = await prisma.post.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return results;
}

/**
 * Lists post summaries (no body text) newest-first with like and comment counts.
 * Public read.
 */
export async function getPostSummaries(): Promise<PostSummary[]> {
  return prisma.post.findMany({
    where: { published: true, deletedAt: null },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      imageUrl: true,
      imageHint: true,
      author: true,
      authorAvatarUrl: true,
      authorAvatarHint: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { likes: true, comments: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Finds a single published post by slug. Public read.
 * @param slug - URL slug of the post.
 * @returns the post, or null when no published post uses that slug.
 */
export async function getPostBySlug(slug: string): Promise<Post | null> {
  const result = await prisma.post.findFirst({
    where: { slug, published: true, deletedAt: null },
  });
  return result;
}

// Helper function to generate a URL-friendly slug
function generateSlug(title: string): string {
  return String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // remove non-word chars, but keep spaces and hyphens
    .replace(/[\s_-]+/g, '-') // collapse whitespace and underscores to a single hyphen
    .replace(/^-+|-+$/g, ''); // trim leading/trailing hyphens
}

// Helper function to ensure slug is unique
async function generateUniqueSlug(title: string): Promise<string> {
  const baseSlug = generateSlug(title);
  let uniqueSlug = baseSlug;
  let counter = 1;

  // Check if the slug already exists and append a number if it does
  while (await prisma.post.findUnique({ where: { slug: uniqueSlug } })) {
    uniqueSlug = `${baseSlug}-${counter}`;
    counter++;
  }
  return uniqueSlug;
}

/**
 * Creates a blog post with a generated unique slug and placeholder fallbacks.
 *
 * Requires an authenticated ADMIN session; validates with PostInputSchema.
 * Revalidates the dashboard, `/blog`, the new post page and `/`.
 * @param data - title, description, content, author and optional image fields.
 * @returns the created post.
 */
export async function createPost(
  data: z.infer<typeof PostInputSchema>
): Promise<Post> {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  const validatedData = PostInputSchema.parse(data);
  const uniqueSlug = await generateUniqueSlug(validatedData.title);

  const newPost = await prisma.post.create({
    data: {
      ...validatedData,
      title: validatedData.title,
      description: validatedData.description,
      content: validatedData.content,
      author: validatedData.author,
      slug: uniqueSlug,
      imageUrl: validatedData.imageUrl ?? placeholderImages.blog1Image.imageUrl,
      imageHint: placeholderImages.blog1Image.imageHint,
      authorAvatarUrl:
        validatedData.authorAvatarUrl ??
        placeholderImages.testimonial1Image.imageUrl,
      authorAvatarHint: placeholderImages.testimonial1Image.imageHint,
      userId: session.user.id,
    },
  });

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/content');
  revalidatePath('/dashboard/analytics');
  revalidatePath('/blog');
  revalidatePath(`/blog/${newPost.slug}`);
  revalidatePath('/');
  return newPost;
}

/**
 * Updates an existing post by id.
 *
 * Requires an authenticated ADMIN session; validates the full object with
 * PostSchema. Revalidates the dashboard, `/blog`, the post page and `/`.
 * @param post - complete post object carrying the id to update.
 * @returns the updated post.
 */
export async function updatePost(post: Post): Promise<Post> {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  try {
    const validatedData = PostSchema.parse(post);
    const { id, slug } = validatedData; 

    const {
      id: _id,
      slug: _slug,
      createdAt: _createdAt,
      userId: _userId,
      likes: _likes,
      comments: _comments,
      ...dataToUpdate
    } = validatedData;

    const updatedPost = await prisma.post.update({
      where: { id },
      data: dataToUpdate,
    });

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/content');
    revalidatePath('/dashboard/analytics');
    revalidatePath('/blog');
    revalidatePath(`/blog/${slug}`); 
    revalidatePath('/');
    return updatedPost;
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(
        `Validation failed: ${error.errors.map((e) => e.message).join(', ')}`
      );
    } else {
      throw new Error('Failed to update post due to a server error.');
    }
  }
}

/**
 * Deletes a post and revalidates the pages that listed it.
 *
 * Requires an authenticated ADMIN session.
 * @param postId - id of the post to remove.
 */
export async function deletePost(postId: number): Promise<void> {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (post) {
    await prisma.post.delete({ where: { id: postId } });
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/content');
    revalidatePath('/dashboard/analytics');
    revalidatePath('/blog');
    revalidatePath(`/blog/${post.slug}`);
    revalidatePath('/');
  }
}

/**
 * Publishes or unpublishes a post.
 *
 * Requires an authenticated ADMIN session. Revalidates the dashboard, `/blog`,
 * the post page and `/`.
 * @param id - id of the post to publish or unpublish.
 * @param published - true to show it publicly, false to hide it.
 * @returns the updated post.
 */
export async function setPostPublished(id: number, published: boolean) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  const post = await prisma.post.update({
    where: { id },
    data: { published },
  });

  revalidatePath('/dashboard');
  revalidatePath('/dashboard/content');
  revalidatePath('/dashboard/analytics');
  revalidatePath('/blog');
  revalidatePath(`/blog/${post.slug}`);
  revalidatePath('/');
  return post;
}

/**
 * Revalidates the post page for a signed-in user's reaction.
 *
 * Requires an authenticated session; the current implementation persists nothing
 * and only revalidates `/blog/[slug]`.
 * @param postId - id of the post being reacted to.
 * @param emoji - reaction identifier (unused by the current implementation).
 */
export async function toggleReaction(postId: number, emoji: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error('You must be signed in to react.');
  }

  const userId = session.user.id;

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { slug: true }
  });

  if (post) {
    revalidatePath(`/blog/${post.slug}`);
  }
}
