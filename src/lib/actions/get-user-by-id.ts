import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

/**
 * Looks up a user's public profile fields (id, name, image).
 *
 * Requires an authenticated session.
 * @param userId - id of the user to fetch.
 * @returns the user, or null when no row matches.
 */
export async function getUserById(userId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, image: true },
  });

  return user;
}
