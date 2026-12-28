'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getUserById } from '@/lib/actions/get-user-by-id';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';

const LikeInputSchema = z.object({
  postId: z.number(),
});

// Blog routes are served at /blog/[slug], so a post id cannot be revalidated directly.
async function revalidatePostById(postId: number) {
  try {
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { slug: true },
    });
    revalidatePath(post ? `/blog/${post.slug}` : '/blog');
  } catch (error) {
    console.error('[LIKE_REVALIDATE_ERROR]:', describeError(error));
    revalidatePath('/blog');
  }
}

/**
 * Records a like from the signed-in user on a post.
 *
 * Requires an authenticated session; rate-limited to 10/min per IP and rejects
 * duplicates. Revalidates the post page.
 * @param data - object carrying the `postId` to like.
 * @returns the created Like row.
 */
export async function likePost(data: z.infer<typeof LikeInputSchema>) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error('You must be signed in to like a post.');
  }

  // Public write: 10 likes/min per IP.
  const limit = await rateLimitByClientIp('like:create', RATE_LIMITS.publicWrite);
  if (!limit.allowed) {
    throw new Error('Too many requests. Please try again shortly.');
  }

  const user = await getUserById(session.user.id);

  if (!user) {
    throw new Error('User not found.');
  }

  const validatedData = LikeInputSchema.parse(data);

  const existingLike = await prisma.like.findUnique({
    where: {
      userId_postId: {
        userId: session.user.id,
        postId: validatedData.postId,
      },
    },
  });

  if (existingLike) {
    throw new Error('You have already liked this post.');
  }

  const newLike = await prisma.like.create({
    data: {
      userId: session.user.id,
      postId: validatedData.postId,
    },
  });

  await revalidatePostById(newLike.postId);
  return newLike;
}

/**
 * Removes the signed-in user's like from a post.
 *
 * Requires an authenticated session. Revalidates the post page.
 * @param data - object carrying the `postId` to unlike.
 * @returns the deleted Like row.
 */
export async function unlikePost(data: z.infer<typeof LikeInputSchema>) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error('You must be signed in to unlike a post.');
  }

  const user = await getUserById(session.user.id);

  if (!user) {
    throw new Error('User not found.');
  }

  const validatedData = LikeInputSchema.parse(data);

  const deletedLike = await prisma.like.delete({
    where: {
      userId_postId: {
        userId: session.user.id,
        postId: validatedData.postId,
      },
    },
  });

  await revalidatePostById(deletedLike.postId);
  return deletedLike;
}

/**
 * Counts the likes on a post. Public read.
 * @param postId - id of the post.
 * @returns the number of like rows.
 */
export async function getLikes(postId: number) {
  return await prisma.like.count({
    where: { postId },
  });
}

/**
 * Reports whether the signed-in user has liked a post.
 * @param postId - id of the post.
 * @returns false when signed out, otherwise true when a like row exists.
 */
export async function hasLiked(postId: number) {
  const session = await auth();
  if (!session?.user?.id) {
    return false;
  }

  const like = await prisma.like.findUnique({
    where: {
      userId_postId: {
        userId: session.user.id,
        postId,
      },
    },
  });

  return !!like;
}
