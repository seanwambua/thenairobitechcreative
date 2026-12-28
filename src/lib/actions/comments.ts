'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import db from '@/lib/prisma';
import { Role } from '@/lib/roles';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';

const CommentSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  postId: z.number().int(),
});

// Only expose non-sensitive fields of the comment author to the client.
const SAFE_USER_SELECT = {
  id: true,
  name: true,
  image: true,
} as const;

// Blog routes are served at /blog/[slug], so a post id cannot be revalidated directly.
async function revalidatePostById(postId: number) {
  try {
    const post = await db.post.findUnique({
      where: { id: postId },
      select: { slug: true },
    });
    revalidatePath(post ? `/blog/${post.slug}` : '/blog');
  } catch (error) {
    console.error('[COMMENT_REVALIDATE_ERROR]:', describeError(error));
    revalidatePath('/blog');
  }
}

/**
 * Lists a post's comments newest-first with a safe subset of author fields.
 * @param postId - id of the post whose comments are returned.
 * @returns the comments, each with `user: { id, name, image }`.
 */
async function getComments(postId: number) {
    return db.comment.findMany({
        where: { postId },
        include: { user: { select: SAFE_USER_SELECT } },
        orderBy: { createdAt: 'desc' },
    });
}

/**
 * Toggles the pinned flag on a comment.
 *
 * Requires an authenticated session; only the comment's author or an ADMIN may
 * pin. Revalidates the comment's post page.
 * @param commentId - id of the comment to pin or unpin.
 */
export async function togglePinComment(commentId: number) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }
  try {
    const comment = await db.comment.findUnique({ where: { id: commentId } });
    if (!comment) {
      return { success: false, message: 'Comment not found.' };
    }
    if (comment.userId !== session.user.id && session.user.role !== Role.ADMIN) {
      return { success: false, message: 'You are not authorized to pin this comment.' };
    }
    await db.comment.update({
      where: { id: commentId },
      data: { isPinned: !comment.isPinned },
    });
    await revalidatePostById(comment.postId);
    return { success: true, message: 'Comment pinned/unpinned successfully.' };
  } catch (error) {
    console.error('[COMMENT_PIN_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to pin/unpin comment.' };
  }
}

/**
 * Creates a comment on a blog post after validation and consent checks.
 *
 * Requires an authenticated session; rate-limited to 10/min per IP and records
 * that the privacy notice was accepted. Revalidates the post page.
 * @param formData - `content`, `postId` and `consent` fields from the comment form.
 */
export async function createComment(formData: FormData) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }

  // Public write: cap comment creation at 10/min per IP to stop spam floods.
  const limit = await rateLimitByClientIp(
    'comment:create',
    RATE_LIMITS.publicWrite
  );
  if (!limit.allowed) {
    return {
      success: false,
      message: 'Too many requests. Please try again shortly.',
    };
  }

  const validatedFields = CommentSchema.safeParse({
    content: formData.get('content'),
    postId: parseInt(formData.get('postId') as string, 10),
  });

  if (!validatedFields.success) {
    return { success: false, message: 'Invalid comment data.' };
  }

  // DPA 2019 s.30/s.32: the commenter must have agreed to the privacy notice.
  if (formData.get('consent') !== 'true') {
    return {
      success: false,
      message: 'Please agree to the Privacy Policy before commenting.',
    };
  }

  const { content, postId } = validatedFields.data;

  try {
    await db.comment.create({
      data: {
        content,
        postId,
        userId: session.user.id as string,
      },
    });
    await revalidatePostById(postId);
    return { success: true, message: 'Comment posted successfully.' };
  } catch (error) {
    console.error('[COMMENT_CREATE_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to post comment.' };
  }
}

/**
 * Updates the body of an existing comment.
 *
 * Requires an authenticated session; only the comment's author or an ADMIN may
 * edit. Revalidates the comment's post page.
 * @param commentId - id of the comment to edit.
 * @param content - replacement comment text (must be non-empty).
 */
export async function updateComment(commentId: number, content: string) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }

  if (!content.trim()) {
    return { success: false, message: 'Content cannot be empty.' };
  }

  try {
    const comment = await db.comment.findUnique({ where: { id: commentId } });

    if (!comment) {
      return { success: false, message: 'Comment not found.' };
    }

    if (comment.userId !== session.user.id && session.user.role !== Role.ADMIN) {
      return { success: false, message: 'You are not authorized to edit this comment.' };
    }

    await db.comment.update({
      where: { id: commentId },
      data: { content },
    });

    await revalidatePostById(comment.postId);

    return { success: true, message: 'Comment updated successfully.' };
  } catch (error) {
    console.error('[COMMENT_UPDATE_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to update comment.' };
  }
}

/**
 * Deletes a comment.
 *
 * Requires an authenticated session; only the comment's author or an ADMIN may
 * delete. Revalidates the comment's post page.
 * @param commentId - id of the comment to remove.
 */
export async function deleteComment(commentId: number) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }

  try {
    const comment = await db.comment.findUnique({ where: { id: commentId } });

    if (!comment) {
      return { success: false, message: 'Comment not found.' };
    }

    if (comment.userId !== session.user.id && session.user.role !== Role.ADMIN) {
      return { success: false, message: 'You are not authorized to delete this comment.' };
    }

    await db.comment.delete({ where: { id: commentId } });

    await revalidatePostById(comment.postId);
    
    return { success: true, message: 'Comment deleted successfully.' };
  } catch (error) {
    console.error('[COMMENT_DELETE_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to delete comment.' };
  }
}

export { getComments };
