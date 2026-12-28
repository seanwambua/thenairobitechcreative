'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { ChevronDown, LayoutGrid, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Role } from '@/lib/roles';
import { userDisplayName, userInitials } from '@/lib/user-display';

/** The subset of the next-auth session user the menu needs. */
export type MenuUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
};

/**
 * Overhauled account menu: a pill trigger showing the user's photo (or
 * initials) followed by their name, and a dropdown with an identity header
 * (avatar, name, email, admin badge), the Dashboard link for admins and
 * Sign out.
 * @param user - session user (name/email/image/role).
 */
export function UserMenu({ user }: { user: MenuUser }) {
  const router = useRouter();
  const isAdmin = user.role === Role.ADMIN;
  const label = userDisplayName(user);

  const handleSignOut = async () => {
    await signOut({ redirect: false });
    router.push('/');
    router.refresh();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-10 gap-2 rounded-full pl-1 pr-2.5 data-[state=open]:bg-muted"
          aria-label={`Account menu for ${label}`}
        >
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.image ?? undefined} alt={label} />
            <AvatarFallback className="bg-primary/10 font-headline text-xs font-bold text-primary">
              {userInitials(user)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[9rem] truncate text-sm font-medium lg:inline">
            {label}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar className="h-9 w-9">
            <AvatarImage src={user.image ?? undefined} alt={label} />
            <AvatarFallback className="bg-primary/10 font-headline text-xs font-bold text-primary">
              {userInitials(user)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{label}</p>
            {user.email && (
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            )}
          </div>
        </div>

        <DropdownMenuSeparator />

        {isAdmin && (
          <DropdownMenuItem asChild>
            <Link href="/dashboard">
              <LayoutGrid className="mr-2 h-4 w-4" />
              <span>Dashboard</span>
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          onClick={handleSignOut}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Mobile identity block + actions shown inside the collapsed header drawer.
 * @param user - session user.
 * @param onNavigate - called after an item is chosen so the drawer can close.
 */
export function UserMenuMobile({
  user,
  onNavigate,
}: {
  user: MenuUser;
  onNavigate: () => void;
}) {
  const router = useRouter();
  const isAdmin = user.role === Role.ADMIN;
  const label = userDisplayName(user);

  const handleSignOut = async () => {
    onNavigate();
    await signOut({ redirect: false });
    router.push('/');
    router.refresh();
  };

  return (
    <div className="w-full space-y-3 border-t border-border/40 pt-4">
      <div className="flex items-center gap-3 px-1">
        <Avatar className="h-10 w-10">
          <AvatarImage src={user.image ?? undefined} alt={label} />
          <AvatarFallback className="bg-primary/10 font-headline text-sm font-bold text-primary">
            {userInitials(user)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 text-left">
          <p className="truncate text-sm font-semibold">{label}</p>
          {user.email && (
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          )}
        </div>
      </div>
      {isAdmin && (
        <Button asChild variant="outline" className="w-full" onClick={onNavigate}>
          <Link href="/dashboard">
            <LayoutGrid className="mr-2 h-4 w-4" /> Dashboard
          </Link>
        </Button>
      )}
      <Button
        variant="ghost"
        className="w-full text-destructive hover:text-destructive"
        onClick={handleSignOut}
      >
        <LogOut className="mr-2 h-4 w-4" /> Sign out
      </Button>
    </div>
  );
}
