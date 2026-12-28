'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';
import {
  buildMagicLinkUrl,
  buildRegisterUrl,
  expiredMagicTokenWhere,
  generateMagicToken,
  magicIdentifier,
  magicLinkIntent,
  magicTokenExpiry,
  resolveAppBaseUrl,
} from '@/lib/magic-link';
import { sendMagicLinkEmail, sendRegistrationEmail } from '@/lib/email';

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
 * The outcome depends on the account state via `magicLinkIntent`:
 * - approved user (or admin): a single-use token is stored (hashed) and the
 *   sign-in link is emailed;
 * - unknown address or a PENDING account: no token is created; a registration
 *   email linking to `/register` is sent instead;
 * - any other state (e.g. REJECTED): nothing is sent.
 * The response is always the same generic success message so the endpoint
 * cannot be used to discover which emails have accounts (unknown, pending,
 * rejected and approved users all get the same answer, as do internal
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

    switch (magicLinkIntent(user)) {
      case 'signin':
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

          const magicUrl = buildMagicLinkUrl(
            resolveAppBaseUrl(),
            email,
            token,
            callbackUrl
          );
          await sendMagicLinkEmail({ to: email, magicUrl });
        } catch (error) {
          // Delivery/DB failures must not change the response shape (and so
          // cannot signal that the account exists). The token is never logged.
          console.error('[MAGIC_LINK_EMAIL_ERROR]:', describeError(error));
        }
        break;

      case 'register':
        try {
          // No VerificationToken here: this address cannot sign in yet. The
          // registration email just points at /register?email=… so the visitor
          // can request an account, which an admin then approves.
          const registerUrl = buildRegisterUrl(resolveAppBaseUrl(), email);
          await sendRegistrationEmail({ to: email, registerUrl });
        } catch (error) {
          console.error('[MAGIC_LINK_EMAIL_ERROR]:', describeError(error));
        }
        break;

      case 'none':
      default:
        // Rejected (or otherwise ineligible): send nothing, keep the response
        // identical to every other outcome.
        break;
    }
  } catch (error) {
    console.error('[MAGIC_LINK_REQUEST_ERROR]:', describeError(error));
  }

  return { success: true, message: GENERIC_REQUEST_MESSAGE };
}
