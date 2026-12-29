'use client';
import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { getSetting } from '@/lib/actions/settings';
import { Role } from '@/lib/roles';
import { userDisplayName, userInitials } from '@/lib/user-display';
import { useMediaQuery } from '@/hooks/use-media-query';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarTrigger,
  SidebarMenu,
  SidebarInset,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/ui/sidebar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ThemeToggle } from '@/components/theme-toggle';
import { Logo } from '@/components/logo';
import {
  isNavItemActive,
  labelForSegment,
  navGroups,
} from './_components/nav-config';

import {
  Briefcase,
  ChevronDown,
  LogOut,
  MoreHorizontal,
  NotebookText,
  PlusCircle,
  Settings,
  Star,
} from 'lucide-react';

/** The slice of the session user the dashboard layout renders. */
type SessionUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: Role | null;
};

/** Items in the header "New" menu; Post and Project stay admin-only. */
const newMenuItems = [
  {
    href: '/dashboard/content',
    label: 'Post',
    icon: NotebookText,
    adminOnly: true,
  },
  {
    href: '/dashboard/projects',
    label: 'Project',
    icon: Briefcase,
    adminOnly: true,
  },
  { href: '/dashboard/testimonials', label: 'Testimonial', icon: Star },
];

/**
 * Sidebar with the brand block, captioned nav groups and the user card.
 * Rendered inside the SidebarProvider so it can close the mobile drawer.
 */
function DashboardSidebar({
  logoUrl,
  user,
  pathname,
  onNavigate,
  onMouseEnter,
  onMouseLeave,
  onSignOut,
}: {
  logoUrl: string | null;
  user: SessionUser | null;
  pathname: string;
  onNavigate: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onSignOut: () => void;
}) {
  const { setOpenMobile } = useSidebar();
  const isAdmin = user?.role === Role.ADMIN;
  const displayName = userDisplayName({
    name: user?.name,
    email: user?.email,
  });
  const initials = userInitials({ name: user?.name, email: user?.email });

  const handleNavigate = () => {
    onNavigate();
    setOpenMobile(false);
  };

  const visibleGroups = navGroups
    .map((group) => ({
      caption: group.caption,
      items: group.items.filter((item) => !item.adminOnly || isAdmin),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <Sidebar
      collapsible="icon"
      variant="inset"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <SidebarHeader className="px-2 pb-1 pt-3">
        <Link
          href="/dashboard"
          onClick={handleNavigate}
          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 font-headline text-sm font-extrabold text-primary [&_img]:h-full [&_img]:w-full dark:bg-primary/15">
            {logoUrl ? (
              <Logo logoUrl={logoUrl} />
            ) : (
              <span aria-hidden="true">N</span>
            )}
          </span>
          <span className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
            <span className="truncate font-headline text-base font-extrabold leading-none tracking-tight">
              NTC
            </span>
            <span className="mt-1 truncate text-[11px] font-medium leading-none text-muted-foreground">
              Admin
            </span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-2">
        <nav aria-label="Dashboard" className="flex flex-col gap-4">
          {visibleGroups.map((group) => (
            <div key={group.caption} className="flex flex-col gap-1">
              <p className="px-2.5 pb-1 text-[11px] font-medium text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
                {group.caption}
              </p>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const isActive = isNavItemActive(item, pathname);

                  return (
                    <SidebarMenuItem key={item.href} onClick={handleNavigate}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.label}
                        isActive={isActive}
                        className="relative h-9 rounded-lg px-2.5 font-medium text-sidebar-foreground/80 before:absolute before:left-0 before:top-1/2 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-primary before:opacity-0 before:content-[''] data-[active=true]:bg-primary/10 data-[active=true]:font-semibold data-[active=true]:text-primary data-[active=true]:before:opacity-100 dark:data-[active=true]:bg-primary/15 group-data-[collapsible=icon]:before:hidden [&>svg]:text-sidebar-foreground/70 [&[data-active=true]>svg]:text-primary"
                      >
                        <Link
                          href={item.href}
                          aria-current={isActive ? 'page' : undefined}
                        >
                          <item.icon aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </div>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/70 p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  aria-label={`Account menu for ${displayName}`}
                  className="h-14 gap-2.5 rounded-xl border border-sidebar-border bg-card p-2 text-left shadow-sm hover:bg-card data-[state=open]:bg-card data-[state=open]:ring-1 data-[state=open]:ring-primary/30 group-data-[collapsible=icon]:!size-8 group-data-[collapsible=icon]:!rounded-lg group-data-[collapsible=icon]:!p-0"
                >
                  <Avatar className="h-8 w-8 shrink-0 rounded-lg">
                    <AvatarImage src={user?.image ?? undefined} alt={displayName} />
                    <AvatarFallback className="rounded-lg bg-primary/10 font-headline text-[11px] font-bold text-primary dark:bg-primary/15">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="flex min-w-0 flex-1 flex-col gap-1 group-data-[collapsible=icon]:hidden">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-semibold leading-none">
                        {displayName}
                      </span>
                      {isAdmin && (
                        <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-primary dark:bg-primary/15">
                          Admin
                        </span>
                      )}
                    </span>
                    <span className="truncate text-xs leading-none text-muted-foreground">
                      {user?.email ?? ''}
                    </span>
                  </span>
                  <MoreHorizontal
                    aria-hidden="true"
                    className="ml-auto size-4 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden"
                  />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="end" className="w-60">
                <div className="flex items-center gap-3 px-2 py-2">
                  <Avatar className="h-9 w-9 shrink-0 rounded-lg">
                    <AvatarImage src={user?.image ?? undefined} alt={displayName} />
                    <AvatarFallback className="rounded-lg bg-primary/10 font-headline text-xs font-bold text-primary dark:bg-primary/15">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{displayName}</p>
                    {user?.email && (
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    )}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings" onClick={handleNavigate}>
                    <Settings className="mr-2 h-4 w-4" /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={onSignOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const [logoUrl, setLogoUrl] = React.useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const isMobile = useMediaQuery('(max-width: 768px)');

  const pathSegments = pathname.split('/').filter(Boolean);
  const isAdmin = session?.user?.role === Role.ADMIN;

  const handleNavigation = () => {
    if (isMobile) {
      setOpen(false);
    }
  };

  const handleMouseEnter = () => {
    if (!isMobile) {
      setOpen(true);
    }
  };

  const handleMouseLeave = () => {
    if (!isMobile) {
      setOpen(false);
    }
  };

  const handleSignOut = async () => {
    await signOut({ redirect: false });
    router.push('/login');
    router.refresh();
  };

  React.useEffect(() => {
    getSetting('logo')
      .then((url) => setLogoUrl(url))
      .catch(() => setLogoUrl(null));
  }, []);

  return (
    <SidebarProvider open={open} onOpenChange={setOpen}>
      <DashboardSidebar
        logoUrl={logoUrl}
        user={session?.user ?? null}
        pathname={pathname}
        onNavigate={handleNavigation}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onSignOut={handleSignOut}
      />

      <SidebarInset className="bg-muted/40">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground" />
            <Breadcrumb>
              <BreadcrumbList className="min-w-0 flex-nowrap gap-1.5 text-sm sm:gap-2">
                {pathSegments.map((segment, index) => {
                  const href = `/${pathSegments.slice(0, index + 1).join('/')}`;
                  const isLast = index === pathSegments.length - 1;
                  const label = labelForSegment(segment);

                  return (
                    <React.Fragment key={href}>
                      <BreadcrumbItem className="min-w-0">
                        {isLast ? (
                          <BreadcrumbPage className="truncate font-medium">
                            {label}
                          </BreadcrumbPage>
                        ) : (
                          <BreadcrumbLink
                            asChild
                            className="truncate text-muted-foreground"
                          >
                            <Link href={href}>{label}</Link>
                          </BreadcrumbLink>
                        )}
                      </BreadcrumbItem>
                      {!isLast && <BreadcrumbSeparator />}
                    </React.Fragment>
                  );
                })}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="h-9 rounded-full px-3 sm:px-3.5">
                  <PlusCircle aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only sm:not-sr-only">New</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="h-3.5 w-3.5 opacity-70"
                  />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
                  Create new
                </DropdownMenuLabel>
                {newMenuItems
                  .filter((item) => !item.adminOnly || isAdmin)
                  .map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <Link href={item.href}>
                        <item.icon className="mr-2 h-4 w-4" />
                        {item.label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="flex flex-1 flex-col p-4 md:p-8">
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
            {children}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
