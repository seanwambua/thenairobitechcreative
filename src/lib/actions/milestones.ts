'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { MilestoneStatus } from '@prisma/client';

/**
 * Adds a milestone to a project.
 *
 * Requires an authenticated ADMIN session. Revalidates the project dashboard page.
 * @param projectId - project the milestone belongs to.
 * @param title - milestone title.
 * @param description - optional longer description.
 * @returns the created milestone.
 */
export async function createMilestone(projectId: number, title: string, description?: string) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const milestone = await prisma.milestone.create({
    data: {
      projectId,
      title,
      description,
    },
  });

  revalidatePath(`/dashboard/projects/${projectId}`);
  return milestone;
}

/**
 * Updates a milestone's title, description or status.
 *
 * Requires an authenticated ADMIN session. Revalidates the project dashboard page.
 * @param id - id of the milestone to update.
 * @param data - fields to change.
 * @returns the updated milestone.
 */
export async function updateMilestone(id: number, data: { title?: string; description?: string; status?: MilestoneStatus }) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const milestone = await prisma.milestone.update({
    where: { id },
    data,
  });

  revalidatePath(`/dashboard/projects/${milestone.projectId}`);
  return milestone;
}

/**
 * Deletes a milestone.
 *
 * Requires an authenticated ADMIN session. Revalidates the project dashboard page.
 * @param id - id of the milestone to remove.
 */
export async function deleteMilestone(id: number) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const milestone = await prisma.milestone.delete({
    where: { id },
  });

  revalidatePath(`/dashboard/projects/${milestone.projectId}`);
}
