import prisma from '@/lib/prisma';
import DashboardView from './dashboard-view';
import { type Project } from '@/lib/actions/projects';
import type { IconName } from '@/lib/schemas';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  let stats = {
    postCount: 0,
    projectCount: 0,
    testimonialCount: 0,
    recentProjects: [] as Project[],
  };

  try {
    const [postCount, projectCount, testimonialCount, recentProjectsFromDb] =
      await Promise.all([
        prisma.post.count(),
        prisma.project.count(),
        prisma.testimonial.count(),
        prisma.project.findMany({
          take: 5,
          orderBy: {
            createdAt: 'desc',
          },
        }),
      ]);

    const recentProjects: Project[] = recentProjectsFromDb.map((p) => ({
      ...p,
      keyFeatures: (p.keyFeatures || '')
        .split(',')
        .map((feature) => feature.trim()),
      icon: p.icon as IconName,
      url: p.url || null,
      userId: p.userId || null,
    }));

    stats = { postCount, projectCount, testimonialCount, recentProjects };
  } catch (error) {
    // Fall back to the default/empty values rendered below
    console.error('Failed to fetch dashboard data:', error);
  }

  return (
    <DashboardView
      postCount={stats.postCount}
      projectCount={stats.projectCount}
      testimonialCount={stats.testimonialCount}
      recentProjects={stats.recentProjects}
    />
  );
}
