import {
  Briefcase,
  ClipboardList,
  Image as ImageIcon,
  LayoutGrid,
  LineChart,
  NotebookText,
  Settings,
  Star,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

/** One dashboard sidebar link. */
export type DashboardNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only match when the pathname is exactly `href` (used for Overview). */
  exact?: boolean;
  /** Hidden from users who are not admins. */
  adminOnly?: boolean;
};

/** A captioned group of sidebar links. */
export type DashboardNavGroup = {
  caption: string;
  items: DashboardNavItem[];
};

/** Sidebar navigation, grouped and captioned. Order within Content mirrors the live routes. */
export const navGroups: DashboardNavGroup[] = [
  {
    caption: 'Overview',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutGrid, exact: true },
      {
        href: '/dashboard/analytics',
        label: 'Analytics',
        icon: LineChart,
        adminOnly: true,
      },
    ],
  },
  {
    caption: 'Content',
    items: [
      {
        href: '/dashboard/content',
        label: 'Blog Posts',
        icon: NotebookText,
        adminOnly: true,
      },
      {
        href: '/dashboard/projects',
        label: 'Projects',
        icon: Briefcase,
        adminOnly: true,
      },
      { href: '/dashboard/testimonials', label: 'Testimonials', icon: Star },
      {
        href: '/dashboard/quotations',
        label: 'Inquiries',
        icon: ClipboardList,
        adminOnly: true,
      },
    ],
  },
  {
    caption: 'Site',
    items: [
      {
        href: '/dashboard/media',
        label: 'Site Assets',
        icon: ImageIcon,
        adminOnly: true,
      },
      {
        href: '/dashboard/users',
        label: 'User Management',
        icon: Users,
        adminOnly: true,
      },
      { href: '/dashboard/settings', label: 'Settings', icon: Settings },
      {
        href: '/dashboard/troubleshooting',
        label: 'System Health',
        icon: Wrench,
        adminOnly: true,
      },
    ],
  },
];

/** Route segment → human label, matching the sidebar names. */
const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  analytics: 'Analytics',
  content: 'Blog Posts',
  projects: 'Projects',
  testimonials: 'Testimonials',
  quotations: 'Inquiries',
  media: 'Site Assets',
  users: 'User Management',
  settings: 'Settings',
  troubleshooting: 'System Health',
};

/**
 * Turns a URL segment into a readable breadcrumb label: known routes map to
 * their sidebar name, numeric or very long (id-like) segments become
 * "Details", and anything else keeps a capitalised, de-slugged fallback.
 * @param segment - a single pathname segment, e.g. "media" or "42".
 * @returns the label to render.
 */
export function labelForSegment(segment: string): string {
  const mapped = SEGMENT_LABELS[segment.toLowerCase()];
  if (mapped) return mapped;
  if (/^\d+$/.test(segment) || segment.length > 24) return 'Details';
  const words = segment.replace(/[-_]+/g, ' ').trim();
  if (!words) return 'Details';
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Whether a nav item should render as the active page. The overview item only
 * matches `/dashboard` exactly; other items match their own subtree.
 * @param item - the nav item's href plus its `exact` flag.
 * @param pathname - the current pathname.
 */
export function isNavItemActive(
  item: Pick<DashboardNavItem, 'href' | 'exact'>,
  pathname: string
): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
