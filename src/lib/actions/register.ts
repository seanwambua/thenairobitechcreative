'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';
import { Role, UserStatus } from '@/lib/roles';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';

/** Same text whether the address was new, already pending, or already taken. */
const GENERIC_REGISTER_MESSAGE =
  'If that email can be registered, it is now pending approval.';

type RegisterResponse =
  | { success: true; message: string }
  | { success: false; error: string };

const RequestRegistrationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: 'Name must be at least 2 characters.' })
    .max(80, { message: 'Name must be at most 80 characters.' }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email({ message: 'Please enter a valid email address.' }),
});

/**
 * Requests an account from the public `/register` page.
 *
 * No authentication required; rate-limited per IP (5 requests / 10 min) with
 * its own bucket so it cannot drain the sign-in quota. A brand-new address
 * becomes a USER/PENDING row with no password (sign-in is passwordless, so
 * `hashedPassword` stays null and can never match). Existing rows are left
 * untouched — PENDING stays pending, APPROVED/REJECTED are not flipped — and
 * the response is always the same generic message so the form cannot be used
 * to probe which emails have accounts. No email is sent from here: the
 * registration link that brought the visitor to /register was already emailed
 * by `requestMagicLink`.
 * @param input - name and email from the register form.
 */
export async function requestRegistration(input: {
  name: string;
  email: string;
}): Promise<RegisterResponse> {
  const limit = await rateLimitByClientIp(
    'auth:register',
    RATE_LIMITS.signup
  );
  if (!limit.allowed) {
    return { success: false, error: 'Too many requests. Please try again later.' };
  }

  const validation = RequestRegistrationSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error:
        validation.error.issues[0]?.message ?? 'Please check your details.',
    };
  }

  const { name, email } = validation.data;

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!existing) {
      await prisma.user.create({
        data: {
          name,
          email,
          role: Role.USER,
          status: UserStatus.PENDING,
          // Passwordless accounts have no usable password.
          hashedPassword: null,
        },
      });
    }
    // Existing rows are left as they are, whatever their status.
  } catch (error) {
    // A concurrent duplicate (unique email) or DB outage must not change the
    // response shape: that would reveal whether the address exists.
    console.error('[REGISTER_REQUEST_ERROR]:', describeError(error));
  }

  return { success: true, message: GENERIC_REGISTER_MESSAGE };
}
