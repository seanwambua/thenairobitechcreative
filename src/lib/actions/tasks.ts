'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { TaskStatus } from '@prisma/client';

/**
 * Adds a task to an existing milestone.
 *
 * Requires an authenticated ADMIN session. Revalidates the project dashboard page.
 * @param milestoneId - milestone the task belongs to.
 * @param title - task title.
 * @returns the created task.
 */
export async function createTask(milestoneId: number, title: string) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const milestone = await prisma.milestone.findUnique({ where: { id: milestoneId } });
  if (!milestone) throw new Error('Milestone not found');

  const task = await prisma.task.create({
    data: {
      milestoneId,
      title,
    },
  });

  revalidatePath(`/dashboard/projects/${milestone.projectId}`);
  return task;
}

/**
 * Updates a task's title or status.
 *
 * Requires an authenticated ADMIN session. Revalidates the project dashboard page.
 * @param id - id of the task to update.
 * @param data - fields to change.
 * @returns the updated task, including its milestone.
 */
export async function updateTask(id: number, data: { title?: string; status?: TaskStatus }) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const task = await prisma.task.update({
    where: { id },
    include: { milestone: true },
    data,
  });

  revalidatePath(`/dashboard/projects/${task.milestone.projectId}`);
  return task;
}

/**
 * Deletes a task.
 *
 * Requires an authenticated ADMIN session. Revalidates the project dashboard page.
 * @param id - id of the task to remove.
 */
export async function deleteTask(id: number) {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) throw new Error('Unauthorized');

  const task = await prisma.task.delete({
    where: { id },
    include: { milestone: true },
  });

  revalidatePath(`/dashboard/projects/${task.milestone.projectId}`);
}
