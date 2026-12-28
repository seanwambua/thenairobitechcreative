'use server';

import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';
import {
  buildResetUrl,
  generateResetToken,
  hashResetToken,
  resetTokenExpiry,
} from '@/lib/password-reset';
import { sendPasswordResetEmail } from '@/lib/email';

/** Same text for every request outcome: never reveals whether the email exists. */
const GENERIC_REQUEST_MESSAGE =
  'If an account exists for that email, a reset link has been sent.';

/** Same text for a missing, expired or mismatched token: no account enumeration. */
const GENERIC_RESET_ERROR =
  'This reset link is invalid or has expired. Please request a new one.';

type PasswordResetResponse =
  | { success: true; message?: string }
  | { success: false; error: string };

const RequestResetSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: 'Please enter a valid email address.' }),
});

const ResetPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: 'Please enter a valid email address.' }),
  token: z.string().min(1, { message: 'The reset link is missing its token.' }),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters.' }),
});

/**
 * Starts the forgot-password flow.
 *
 * No authentication required; rate-limited per IP like signup. For an existing
 * account a single-use token is stored (hashed) and the reset link is emailed.
 * The response is always the same generic success message so the endpoint
 * cannot be used to discover which emails have accounts.
 * @param input - the email address entered on /forgot-password.
 */
export async function requestPasswordReset(input: {
  email: string;
}): Promise<PasswordResetResponse> {
  // Same tight preset as signup: 5 requests / 10 min per IP.
  const limit = await rateLimitByClientIp(
    'password:reset-request',
    RATE_LIMITS.signup
  );
  if (!limit.allowed) {
    return { success: false, error: 'Too many requests. Please try again later.' };
  }

  const validation = RequestResetSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ?? 'Please enter a valid email address.',
    };
  }

  const email = validation.data.email;

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      try {
        const { token, tokenHash } = generateResetToken();

        // One active token per address: replace any earlier request.
        await prisma.verificationToken.deleteMany({ where: { identifier: email } });
        await prisma.verificationToken.create({
          data: {
            identifier: email,
            token: tokenHash,
            expires: resetTokenExpiry(),
          },
        });

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9003';
        const resetUrl = buildResetUrl(baseUrl, email, token);
        await sendPasswordResetEmail({ to: email, resetUrl });
      } catch (error) {
        // Delivery/DB failures must not change the response shape (and so
        // cannot signal that the account exists). The token is never logged.
        console.error('[PASSWORD_RESET_EMAIL_ERROR]:', describeError(error));
      }
    }
  } catch (error) {
    console.error('[PASSWORD_RESET_REQUEST_ERROR]:', describeError(error));
  }

  return { success: true, message: GENERIC_REQUEST_MESSAGE };
}

/**
 * Completes the reset: validates the token for the email, stores a new bcrypt
 * hash (cost 12) and consumes every reset token for that address.
 *
 * Rate-limited per IP. Missing/expired tokens and unknown accounts all return
 * the same generic error.
 * @param input - email and token from the link, plus the new password.
 */
export async function resetPassword(input: {
  email: string;
  token: string;
  password: string;
}): Promise<PasswordResetResponse> {
  const limit = await rateLimitByClientIp('password:reset', RATE_LIMITS.signup);
  if (!limit.allowed) {
    return { success: false, error: 'Too many requests. Please try again later.' };
  }

  const validation = ResetPasswordSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0]?.message ?? 'Invalid input.',
    };
  }

  const { email, token, password } = validation.data;

  try {
    const tokenHash = hashResetToken(token);
    const record = await prisma.verificationToken.findUnique({
      where: { identifier_token: { identifier: email, token: tokenHash } },
    });

    if (!record) {
      return { success: false, error: GENERIC_RESET_ERROR };
    }

    if (record.expires.getTime() < Date.now()) {
      await prisma.verificationToken.deleteMany({ where: { identifier: email } });
      return { success: false, error: GENERIC_RESET_ERROR };
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      await prisma.verificationToken.deleteMany({ where: { identifier: email } });
      return { success: false, error: GENERIC_RESET_ERROR };
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { hashedPassword },
    });
    await prisma.verificationToken.deleteMany({ where: { identifier: email } });

    return { success: true };
  } catch (error) {
    console.error('[PASSWORD_RESET_ERROR]:', describeError(error));
    return {
      success: false,
      error: 'We could not reset your password. Please try again.',
    };
  }
}
