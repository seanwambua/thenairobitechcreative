'use client';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  ArrowUpRight,
  Briefcase,
  Image as ImageIcon,
  NotebookText,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Project } from '@/lib/actions/projects';

interface DashboardViewProps {
  postCount: number;
  projectCount: number;
  testimonialCount: number;
  recentProjects: Project[];
}

/** Date format for project rows; fixed to Nairobi time so server and client agree. */
const dateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'Africa/Nairobi',
});

/** Parses a date value, returning null for invalid dates. */
function toDate(value: Date | string): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a project timestamp as e.g. "Dec 28, 2026" (empty string if invalid).
 * @param value - the project's createdAt date.
 */
function formatDate(value: Date | string): string {
  const date = toDate(value);
  return date ? dateFormatter.format(date) : '';
}

/** ISO string for a `<time dateTime>` attribute, or undefined if invalid. */
function isoDate(value: Date | string): string | undefined {
  return toDate(value)?.toISOString();
}

type QuickAction = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

const quickActions: QuickAction[] = [
  {
    href: '/dashboard/content',
    label: 'Write a post',
    description: 'Draft or publish a blog article',
    icon: NotebookText,
  },
  {
    href: '/dashboard/projects',
    label: 'Manage projects',
    description: 'Add work to the portfolio',
    icon: Briefcase,
  },
  {
    href: '/dashboard/users',
    label: 'Review users',
    description: 'Approve or manage accounts',
    icon: Users,
  },
  {
    href: '/dashboard/media',
    label: 'Update site assets',
    description: 'Photos, logos and media files',
    icon: ImageIcon,
  },
];

function DashboardView({
  postCount,
  projectCount,
  testimonialCount,
  recentProjects,
}: DashboardViewProps) {
  const { data: session } = useSession();
  const firstName = session?.user?.name?.trim().split(/\s+/)[0] || null;

  const stats: {
    label: string;
    value: number;
    descriptor: string;
    icon: LucideIcon;
  }[] = [
    {
      label: 'Blog posts',
      value: postCount,
      descriptor: 'Articles published on the site',
      icon: NotebookText,
    },
    {
      label: 'Projects',
      value: projectCount,
      descriptor: 'Portfolio projects managed',
      icon: Briefcase,
    },
    {
      label: 'Testimonials',
      value: testimonialCount,
      descriptor: 'Client quotes shown on the site',
      icon: Star,
    },
  ];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="font-headline text-2xl font-extrabold tracking-tight sm:text-3xl">
          Welcome back{firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          A quick look at what is live on The Nairobi Tech Creative site right
          now.
        </p>
      </header>

      <section aria-label="Site totals" className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="rounded-2xl border-border/70 shadow-none"
          >
            <div className="flex flex-col gap-4 p-5 sm:p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-primary/15">
                <stat.icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <p className="font-headline text-3xl font-extrabold tabular-nums tracking-tight">
                  {stat.value}
                </p>
                <p className="mt-1 text-sm font-medium">{stat.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {stat.descriptor}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section
          aria-labelledby="recent-projects-heading"
          className="lg:col-span-2"
        >
          <Card className="h-full rounded-2xl border-border/70 shadow-none">
            <div className="flex items-start justify-between gap-3 p-5 pb-4 sm:p-6 sm:pb-4">
              <div className="min-w-0">
                <h2
                  id="recent-projects-heading"
                  className="font-headline text-base font-bold"
                >
                  Recent projects
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  The latest work added to your portfolio.
                </p>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="-mr-2 shrink-0 text-muted-foreground hover:text-foreground"
              >
                <Link href="/dashboard/projects">
                  View all
                  <ArrowUpRight aria-hidden="true" className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {recentProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1 border-t border-border/60 px-6 py-12 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <Briefcase aria-hidden="true" className="h-5 w-5" />
                </span>
                <p className="mt-2 text-sm font-medium">No projects yet</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Projects you add to the portfolio will appear here.
                </p>
                <Button asChild size="sm" variant="outline" className="mt-3">
                  <Link href="/dashboard/projects">Add a project</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border/60 border-t border-border/60">
                {recentProjects.map((project) => (
                  <li key={project.id}>
                    <Link
                      href={`/dashboard/projects/${project.id}`}
                      className="group flex items-center gap-3 px-5 py-3.5 outline-none transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/15">
                        <Briefcase aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium">
                            {project.title}
                          </span>
                          {project.isFavorite && (
                            <>
                              <Star
                                aria-hidden="true"
                                className="h-3 w-3 shrink-0 fill-primary text-primary"
                              />
                              <span className="sr-only">Favorite project</span>
                            </>
                          )}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {project.description}
                        </span>
                      </span>
                      <time
                        dateTime={isoDate(project.createdAt)}
                        className="hidden shrink-0 text-xs tabular-nums text-muted-foreground sm:block"
                      >
                        {formatDate(project.createdAt)}
                      </time>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <section aria-labelledby="quick-actions-heading">
          <Card className="h-full rounded-2xl border-border/70 shadow-none">
            <div className="p-5 pb-3 sm:p-6 sm:pb-3">
              <h2
                id="quick-actions-heading"
                className="font-headline text-base font-bold"
              >
                Quick actions
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Jump straight to the work you do most.
              </p>
            </div>
            <div className="flex flex-col gap-0.5 px-3 pb-3 sm:px-4 sm:pb-4">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-3 rounded-xl px-2 py-2.5 outline-none transition-colors hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-primary/15">
                    <action.icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {action.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {action.description}
                    </span>
                  </span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                  />
                </Link>
              ))}
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
}

export default DashboardView;
