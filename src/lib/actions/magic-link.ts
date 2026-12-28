'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';
import { Role } from '@/lib/roles';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';
import {
  buildMagicLinkUrl,
  expiredMagicTokenWhere,
  generateMagicToken,
  hashMagicToken,
  magicIdentifier,
  magicTokenExpiry,
} from '@/lib/magic-link';
import { sendMagicLinkEmail } from '@/lib/email';

/** Same text for every request outcome: never reveals whether the email exists. */
const GENERIC_REQUEST_MESSAGE =
  'If an account exists for that email, a sign-in link has been sent.';

type MagicLinkResponse =
  | { success: true; message: string }
  | { success: false; error: string };

const RequestMagicLinkSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: 'Please enter a valid email address.' }),
  callbackUrl: z.string().optional(),
});

/**
 * Returns `callbackUrl` only when it is a same-origin relative path
 * (`/foo`, never `//evil.com` or `/\evil.com`); anything else is dropped.
 */
function sanitizeCallbackUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return undefined;
  }
  return value;
}

/**
 * Starts the passwordless sign-in flow.
 *
 * No authentication required; rate-limited per IP like the old reset request.
 * For an existing, approved account a single-use token is stored (hashed) and
 * the sign-in link is emailed. The response is always the same generic success
 * message so the endpoint cannot be used to discover which emails have accounts
 * (unknown, pending and rejected users all get the same answer, as do internal
 * failures).
 * @param input - the email address entered on /login, plus an optional
 *   same-origin path to return to after sign-in.
 */
export async function requestMagicLink(input: {
  email: string;
  callbackUrl?: string;
}): Promise<MagicLinkResponse> {
  // Same tight preset as the old reset request: 5 requests / 10 min per IP.
  const limit = await rateLimitByClientIp(
    'auth:magic-link',
    RATE_LIMITS.signup
  );
  if (!limit.allowed) {
    return { success: false, error: 'Too many requests. Please try again later.' };
  }

  const validation = RequestMagicLinkSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ?? 'Please enter a valid email address.',
    };
  }

  const email = validation.data.email;
  const identifier = magicIdentifier(email);
  const callbackUrl = sanitizeCallbackUrl(validation.data.callbackUrl);

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    // Only approved users (or admins) can sign in: skip token creation for
    // everyone else, but keep the response identical.
    if (user && (user.status === 'APPROVED' || user.role === Role.ADMIN)) {
      try {
        const { token, tokenHash } = generateMagicToken();

        // One row per request: drop only the expired ones, so a link from an
        // earlier email keeps working until it expires or is used once.
        await prisma.verificationToken.deleteMany({
          where: expiredMagicTokenWhere(identifier),
        });
        await prisma.verificationToken.create({
          data: {
            identifier,
            token: tokenHash,
            expires: magicTokenExpiry(),
          },
        });

        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9003';
        const magicUrl = buildMagicLinkUrl(baseUrl, email, token, callbackUrl);
        await sendMagicLinkEmail({ to: email, magicUrl });
      } catch (error) {
        // Delivery/DB failures must not change the response shape (and so
        // cannot signal that the account exists). The token is never logged.
        console.error('[MAGIC_LINK_EMAIL_ERROR]:', describeError(error));
      }
    }
  } catch (error) {
    console.error('[MAGIC_LINK_REQUEST_ERROR]:', describeError(error));
  }

  return { success: true, message: GENERIC_REQUEST_MESSAGE };
}
