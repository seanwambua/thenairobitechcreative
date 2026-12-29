'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';
import { TestimonialSchema } from '@/lib/schemas';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import type { Testimonial } from '@prisma/client';

const TestimonialInput = TestimonialSchema.omit({ id: true, createdAt: true, updatedAt: true, userId: true });

/**
 * Lists every testimonial, including owner ids, for the dashboard.
 *
 * Requires an authenticated ADMIN session.
 */
export async function getAllTestimonials(): Promise<Testimonial[]> {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }
  return prisma.testimonial.findMany();
}

/** Public fields only: never expose userId (or the relation) on public pages. */
export type PublicTestimonial = Pick<
  Testimonial,
  'id' | 'quote' | 'author' | 'title' | 'avatarUrl' | 'avatarHint'
>;

/**
 * Lists testimonials with only the publicly safe fields. Public read.
 */
export async function getPublicTestimonials(): Promise<PublicTestimonial[]> {
  return prisma.testimonial.findMany({
    where: { published: true },
    select: {
      id: true,
      quote: true,
      author: true,
      title: true,
      avatarUrl: true,
      avatarHint: true,
    },
  });
}

/**
 * Creates a testimonial owned by the signed-in user.
 *
 * Requires an authenticated session (any role). Revalidates `/`.
 * @param data - validated quote, author, title and avatar fields.
 * @returns the created testimonial.
 */
export async function createTestimonial(data: z.infer<typeof TestimonialInput>) {
  const session = await auth();
  const userId = session?.user?.id;
  // Publishing a homepage testimonial is admin-only (any signed-in user could
  // otherwise inject an arbitrary avatar URL and quote).
  if (!userId || session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const validatedData = TestimonialInput.parse(data);
  const testimonial = await prisma.testimonial.create({ data: { ...validatedData, userId } });
  revalidatePath('/');
  return testimonial;
}

/**
 * Updates a testimonial the caller owns, or any testimonial for an ADMIN.
 *
 * Requires an authenticated session. Revalidates `/`.
 * @param id - id of the testimonial to update.
 * @param data - replacement quote, author, title and avatar fields.
 * @returns the updated testimonial.
 */
export async function updateTestimonial(id: number, data: z.infer<typeof TestimonialInput>) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new Error('Unauthorized');

  const existing = await prisma.testimonial.findUnique({ where: { id } });
  if (!existing) throw new Error('Testimonial not found.');

  if (session?.user?.role !== Role.ADMIN && existing.userId !== userId) {
    throw new Error('Unauthorized');
  }

  const validatedData = TestimonialInput.parse(data);
  const testimonial = await prisma.testimonial.update({ where: { id }, data: validatedData });
  revalidatePath('/');
  return testimonial;
}

/**
 * Deletes a testimonial the caller owns, or any testimonial for an ADMIN.
 *
 * Requires an authenticated session. Revalidates `/`.
 * @param id - id of the testimonial to remove.
 * @returns the deleted testimonial.
 */
export async function deleteTestimonial(id: number) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new Error('Unauthorized');

  const existing = await prisma.testimonial.findUnique({ where: { id } });
  if (!existing) throw new Error('Testimonial not found.');

  if (session?.user?.role !== Role.ADMIN && existing.userId !== userId) {
    throw new Error('Unauthorized');
  }

  const testimonial = await prisma.testimonial.delete({ where: { id } });
  revalidatePath('/');
  return testimonial;
}

/**
 * Publishes or unpublishes a testimonial on the public homepage.
 *
 * Requires an authenticated ADMIN session. Revalidates `/`.
 * @param id - id of the testimonial to publish or unpublish.
 * @param published - true to show it publicly, false to hide it.
 * @returns the updated testimonial.
 */
export async function setTestimonialPublished(id: number, published: boolean) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    throw new Error('Unauthorized');
  }

  const testimonial = await prisma.testimonial.update({
    where: { id },
    data: { published },
  });
  revalidatePath('/');
  return testimonial;
}
