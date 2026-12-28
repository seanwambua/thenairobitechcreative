'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import db  from '@/lib/prisma';
import { Role } from '@/lib/roles';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';
import { POLICY_VERSION } from '@/lib/privacy';

const FeedbackSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  rating: z.coerce.number().min(1, 'Rating is required').max(5, 'Rating must be between 1 and 5'),
  subject: z.string().min(1, 'Subject is required'),
  page: z.string().min(1, 'Page is required'),
  heardFrom: z.string().optional(),
  consent: z.string().optional(),
});

// `heardFrom` is sent as a JSON-encoded string[]; reject malformed input as a
// validation error instead of letting JSON.parse throw into the DB error catch.
function parseHeardFrom(heardFrom?: string): string[] | null {
  if (!heardFrom) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(heardFrom);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/**
 * Stores a feedback submission after validation and consent checks.
 *
 * Requires an authenticated session; rate-limited to 10/min per IP and records
 * the privacy policy version accepted. Revalidates `/`.
 * @param formData - content, rating, subject, page, heardFrom and consent fields.
 */
export async function createFeedback(formData: FormData) {
  const session = await auth();

  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }

  // Public write: 10 feedback submissions/min per IP.
  const limit = await rateLimitByClientIp(
    'feedback:create',
    RATE_LIMITS.publicWrite
  );
  if (!limit.allowed) {
    return {
      success: false,
      message: 'Too many requests. Please try again shortly.',
    };
  }

  const validatedFields = FeedbackSchema.safeParse({
    content: formData.get('content'),
    rating: formData.get('rating'),
    subject: formData.get('subject'),
    page: formData.get('page'),
    heardFrom: formData.get('heardFrom'),
    consent: formData.get('consent'),
  });

  if (!validatedFields.success) {
    // Log field names only; never echo submitted feedback content.
    console.error(
      '[FEEDBACK_VALIDATION_ERROR]:',
      Object.keys(validatedFields.error.flatten().fieldErrors)
    );
    return { success: false, message: 'Invalid feedback data.' };
  }

  // DPA 2019 s.30/s.32: consent to the privacy notice is captured before the
  // row is written; the version in force is recorded as evidence.
  if (validatedFields.data.consent !== 'true') {
    return {
      success: false,
      message: 'Please agree to the Privacy Policy before posting feedback.',
    };
  }

  const { content, rating, subject, page, heardFrom } = validatedFields.data;

  const heardFromValues = parseHeardFrom(heardFrom);
  if (!heardFromValues) {
    return { success: false, message: 'Invalid feedback data.' };
  }

  try {
    await db.feedback.create({
      data: {
        content,
        rating,
        subject,
        page,
        heardFrom: heardFromValues,
        userId: session.user.id as string,
        consentVersion: POLICY_VERSION,
        consentAt: new Date(),
      },
    });
    revalidatePath('/'); // Revalidate all pages
    return { success: true, message: 'Feedback submitted successfully.' };
  } catch (error) {
    console.error('[FEEDBACK_CREATE_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to submit feedback.' };
  }
}

/**
 * Updates feedback the caller owns (or any feedback when the caller is ADMIN).
 *
 * Requires an authenticated session. Revalidates `/`.
 * @param id - id of the feedback row.
 * @param formData - replacement content, rating, subject, page and heardFrom fields.
 */
export async function updateFeedback(id: number, formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }

  const validatedFields = FeedbackSchema.safeParse({
    content: formData.get('content'),
    rating: formData.get('rating'),
    subject: formData.get('subject'),
    page: formData.get('page'),
    heardFrom: formData.get('heardFrom'),
  });

  if (!validatedFields.success) {
    return { success: false, message: 'Invalid feedback data.' };
  }

  const { content, rating, subject, page, heardFrom } = validatedFields.data;

  const heardFromValues = parseHeardFrom(heardFrom);
  if (!heardFromValues) {
    return { success: false, message: 'Invalid feedback data.' };
  }

  try {
    const existingFeedback = await db.feedback.findUnique({ where: { id } });
    if (!existingFeedback) {
      return { success: false, message: 'Feedback not found.' };
    }

    if (existingFeedback.userId !== session.user.id && session.user.role !== Role.ADMIN) {
      return { success: false, message: 'You are not authorized to update this feedback.' };
    }

    await db.feedback.update({
      where: { id },
      data: {
        content,
        rating,
        subject,
        page,
        heardFrom: heardFromValues,
      },
    });
    revalidatePath('/');
    return { success: true, message: 'Feedback updated successfully.' };
  } catch (error) {
    console.error('[FEEDBACK_UPDATE_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to update feedback.' };
  }
}

/**
 * Deletes feedback the caller owns (or any feedback when the caller is ADMIN).
 *
 * Requires an authenticated session. Revalidates `/`.
 * @param id - id of the feedback row to remove.
 */
export async function deleteFeedback(id: number) {
  const session = await auth();
  if (!session?.user) {
    return { success: false, message: 'Authentication required.' };
  }

  try {
    const existingFeedback = await db.feedback.findUnique({ where: { id } });
    if (!existingFeedback) {
      return { success: false, message: 'Feedback not found.' };
    }

    if (existingFeedback.userId !== session.user.id && session.user.role !== Role.ADMIN) {
      return { success: false, message: 'You are not authorized to delete this feedback.' };
    }

    await db.feedback.delete({ where: { id } });
    revalidatePath('/');
    return { success: true, message: 'Feedback deleted successfully.' };
  } catch (error) {
    console.error('[FEEDBACK_DELETE_ERROR]:', describeError(error));
    return { success: false, message: 'Failed to delete feedback.' };
  }
}
