'use server';

/**
 * Data subject rights actions (Kenya Data Protection Act, 2019).
 *
 * - exportData(): access + portability (s.26(b), s.38) — returns the signed-in
 *   user's own personal data as a JSON-serialisable object.
 * - deleteMyAccount(): erasure (s.26(e), s.40) — removes the user's content and
 *   the account itself after password + typed-confirmation checks.
 *
 * Both actions act only on the account of the caller; no user id is ever taken
 * from client input. Kept in a dedicated file so the existing user/comment
 * guards stay untouched.
 */

import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { Role } from '@/lib/roles';
import { POLICY_VERSION } from '@/lib/privacy';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';

/** Account columns included in a subject-access export (never credentials). */
export type ExportedAccount = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: string;
  status: string;
  emailVerified: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

/** Machine-readable copy of everything held about one account (export format 1.0). */
export type UserDataExport = {
  exportedAt: string;
  formatVersion: string;
  policyVersion: string;
  account: ExportedAccount;
  loginMethods: { provider: string; type: string }[];
  comments: {
    id: number;
    content: string;
    postId: number;
    postSlug: string | null;
    postTitle: string | null;
    isPinned: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  }[];
  likes: {
    id: number;
    postId: number;
    postSlug: string | null;
    postTitle: string | null;
    createdAt: Date;
  }[];
  testimonials: {
    id: number;
    quote: string;
    author: string;
    title: string;
    avatarUrl: string;
    createdAt: Date;
    updatedAt: Date;
  }[];
  feedback: {
    id: number;
    content: string;
    rating: number;
    subject: string;
    page: string;
    heardFrom: unknown;
    consentVersion: string | null;
    consentAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }[];
};

/** Outcome of exportData(): the export payload and filename, or an error message. */
export type ExportDataResult =
  | { success: true; data: UserDataExport; filename: string }
  | { success: false; error: string };

/** Outcome of deleteMyAccount(): a confirmation message, or an error message. */
export type DeleteAccountResult =
  | { success: true; message: string }
  | { success: false; error: string };

/**
 * Returns every row we hold that is linked to the signed-in user.
 *
 * Requires an authenticated session; only ever reads the caller's own rows.
 * `hashedPassword`, OAuth tokens and session tokens are deliberately excluded:
 * they are credentials, not data the user needs a portable copy of.
 * @returns the export payload plus a timestamped filename, or an error message.
 */
export async function exportData(): Promise<ExportDataResult> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { success: false, error: 'You must be signed in to download your data.' };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        status: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return { success: false, error: 'Account not found.' };
    }

    const [comments, likes, testimonials, feedback, accounts] = await Promise.all([
      prisma.comment.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          content: true,
          postId: true,
          isPinned: true,
          createdAt: true,
          updatedAt: true,
          deletedAt: true,
          post: { select: { slug: true, title: true } },
        },
      }),
      prisma.like.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          postId: true,
          createdAt: true,
          post: { select: { slug: true, title: true } },
        },
      }),
      prisma.testimonial.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          quote: true,
          author: true,
          title: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.feedback.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          content: true,
          rating: true,
          subject: true,
          page: true,
          heardFrom: true,
          consentVersion: true,
          consentAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.account.findMany({
        where: { userId },
        select: { provider: true, type: true },
      }),
    ]);

    const data: UserDataExport = {
      exportedAt: new Date().toISOString(),
      formatVersion: '1.0',
      policyVersion: POLICY_VERSION,
      account: user,
      loginMethods: accounts,
      comments: comments.map((comment) => ({
        id: comment.id,
        content: comment.content,
        postId: comment.postId,
        postSlug: comment.post?.slug ?? null,
        postTitle: comment.post?.title ?? null,
        isPinned: comment.isPinned,
        createdAt: comment.createdAt,
        updatedAt: comment.updatedAt,
        deletedAt: comment.deletedAt,
      })),
      likes: likes.map((like) => ({
        id: like.id,
        postId: like.postId,
        postSlug: like.post?.slug ?? null,
        postTitle: like.post?.title ?? null,
        createdAt: like.createdAt,
      })),
      testimonials,
      feedback,
    };

    return {
      success: true,
      data,
      filename: `nairobitechcreative-my-data-${new Date().toISOString().slice(0, 10)}.json`,
    };
  } catch (error) {
    console.error('[PRIVACY_EXPORT_ERROR]: export failed');
    return { success: false, error: 'Could not prepare your data export. Please try again.' };
  }
}

/**
 * Deletes the signed-in user's own content and account.
 *
 * Requires an authenticated non-admin session; rate-limited to 5 password
 * attempts / 10 min per IP. Requires the account password and the literal
 * confirmation string `DELETE`. Administrator accounts are blocked so the site
 * cannot be left without an admin through self-service. Account, Session rows
 * cascade from User; posts and projects authored by the user are detached
 * (userId set to null) by the existing foreign keys.
 * @param input - the account password and the typed confirmation string.
 * @returns a success message, or the reason the deletion was refused.
 */
export async function deleteMyAccount(input: {
  password: string;
  confirmation: string;
}): Promise<DeleteAccountResult> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return { success: false, error: 'You must be signed in to delete your account.' };
  }

  if (session?.user?.role === Role.ADMIN) {
    return {
      success: false,
      error:
        'Administrator accounts cannot be deleted from this page. Contact the site owner to remove an admin account.',
    };
  }

  const confirmation = (input?.confirmation ?? '').trim().toUpperCase();
  if (confirmation !== 'DELETE') {
    return { success: false, error: 'Type DELETE exactly to confirm account deletion.' };
  }

  const password = input?.password ?? '';
  if (!password) {
    return { success: false, error: 'Enter your password to confirm account deletion.' };
  }

  // Password confirmation must not be a free brute-force oracle: 5 attempts /
  // 10 min per IP.
  const limit = await rateLimitByClientIp(
    'account:delete',
    RATE_LIMITS.confirmPassword
  );
  if (!limit.allowed) {
    return {
      success: false,
      error: 'Too many attempts. Please try again later.',
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, hashedPassword: true },
    });

    if (!user) {
      return { success: false, error: 'Account not found.' };
    }

    if (!user.hashedPassword) {
      return {
        success: false,
        error:
          'This account has no password on file. Please contact us through the site to have it deleted.',
      };
    }

    const passwordMatches = await bcrypt.compare(password, user.hashedPassword);
    if (!passwordMatches) {
      return { success: false, error: 'The password you entered is incorrect.' };
    }

    await prisma.$transaction([
      prisma.comment.deleteMany({ where: { userId } }),
      prisma.like.deleteMany({ where: { userId } }),
      prisma.testimonial.deleteMany({ where: { userId } }),
      prisma.feedback.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    // No personal data in the log line, only the fact that the erasure ran.
    console.info('[PRIVACY_ACCOUNT_DELETED]: account self-deletion completed');

    revalidatePath('/');
    revalidatePath('/blog');
    revalidatePath('/dashboard');

    return {
      success: true,
      message:
        'Your account, comments, likes, testimonials and feedback have been deleted.',
    };
  } catch (error) {
    console.error('[PRIVACY_DELETE_ERROR]: account self-deletion failed');
    return { success: false, error: 'Could not delete your account. Please try again.' };
  }
}
