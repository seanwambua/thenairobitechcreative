'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { QuotationStatus } from '@prisma/client';
import { RATE_LIMITS, rateLimitByClientIp } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';

// The inquiry form is public, so every field is validated here and only these
// fields are written (no spread of client input -> no mass assignment of
// `status` or other columns).
const QuotationInputSchema = z.object({
  name: z.string().trim().min(2, 'Name is too short.').max(120, 'Name is too long.'),
  email: z.string().trim().email('A valid email is required.').max(254),
  company: z.string().trim().max(160).optional(),
  service: z.string().trim().max(160).optional(),
  message: z
    .string()
    .trim()
    .min(10, 'Project details are too short.')
    .max(5000, 'Project details are too long.'),
});

/**
 * Stores a public inquiry submitted from the contact/quotation form.
 *
 * No authentication required; rate-limited to 10/min per IP and every field is
 * validated, with only whitelisted columns written. Revalidates
 * `/dashboard/quotations`.
 * @param data - name, email, optional company/service and the message body.
 * @returns `{ success: true }`.
 */
export async function createQuotation(data: {
  name: string;
  email: string;
  company?: string;
  service?: string;
  message: string;
}) {
  // Public (unauthenticated) write: 10 inquiries/min per IP.
  const limit = await rateLimitByClientIp(
    'quotation:create',
    RATE_LIMITS.publicWrite
  );
  if (!limit.allowed) {
    throw new Error('Too many requests. Please try again shortly.');
  }

  const validation = QuotationInputSchema.safeParse(data);
  if (!validation.success) {
    throw new Error('Invalid inquiry data.');
  }

  const { name, email, company, service, message } = validation.data;

  try {
    await prisma.quotation.create({
      data: {
        name,
        email,
        company: company || null,
        service: service || null,
        message,
      },
    });
  } catch (error) {
    // Redacted log; the client only receives a generic failure.
    console.error('[QUOTATION_CREATE_ERROR]:', describeError(error));
    throw new Error('Failed to submit inquiry.');
  }

  revalidatePath('/dashboard/quotations');
  return { success: true };
}

/**
 * Lists all inquiries newest-first.
 *
 * Requires an authenticated ADMIN session.
 * @returns the quotation rows.
 */
export async function getQuotations() {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  return prisma.quotation.findMany({
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Moves an inquiry to a new pipeline status.
 *
 * Requires an authenticated ADMIN session. Revalidates `/dashboard/quotations`.
 * @param id - id of the quotation.
 * @param status - new status value.
 * @returns the updated quotation.
 */
export async function updateQuotationStatus(id: number, status: QuotationStatus) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  const quotation = await prisma.quotation.update({
    where: { id },
    data: { status },
  });

  revalidatePath('/dashboard/quotations');
  return quotation;
}

/**
 * Deletes an inquiry.
 *
 * Requires an authenticated ADMIN session. Revalidates `/dashboard/quotations`.
 * @param id - id of the quotation to remove.
 */
export async function deleteQuotation(id: number) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  await prisma.quotation.delete({
    where: { id },
  });

  revalidatePath('/dashboard/quotations');
}
