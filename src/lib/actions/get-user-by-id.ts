import { auth } from '@/lib/auth';
import prisma from '@/lib/prisma';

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
