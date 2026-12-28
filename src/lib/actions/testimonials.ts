'use server';

import { z } from 'zod';
import prisma from '@/lib/prisma';
import { TestimonialSchema } from '@/lib/schemas';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import type { Testimonial } from '@prisma/client';

const TestimonialInput = TestimonialSchema.omit({ id: true, createdAt: true, updatedAt: true, userId: true });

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

export async function getPublicTestimonials(): Promise<PublicTestimonial[]> {
  return prisma.testimonial.findMany({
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

// Create testimonial
export async function createTestimonial(data: z.infer<typeof TestimonialInput>) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new Error('Unauthorized');

  const validatedData = TestimonialInput.parse(data);
  const testimonial = await prisma.testimonial.create({ data: { ...validatedData, userId } });
  revalidatePath('/');
  return testimonial;
}

// Update testimonial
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

// Delete testimonial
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
