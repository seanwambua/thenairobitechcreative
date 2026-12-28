'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, ShieldCheck, User as UserIcon, Trash2, CheckCircle2, XCircle, PlusCircle, Mail, CalendarDays } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { updateUserStatus, updateUserRole, deleteUser } from '@/lib/actions/admin';
import { Role, UserStatus, User } from '@prisma/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { UserEditorDialog } from '@/components/user-editor-dialog';
import { cn } from '@/lib/utils';

type UserActionRunner = (action: () => Promise<any>, successMsg: string) => void;

/** Two-letter initials for the avatar circle (falls back to the email). */
function userInitials(user: Pick<User, 'name' | 'email'>): string {
  const source = (user.name || user.email || '?').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

/** Status pill colours for APPROVED / PENDING / REJECTED. */
const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  PENDING: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  REJECTED: 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400',
};

/**
 * Card for a single user: initials avatar, name/email, role and status pills,
 * joined date and the admin actions menu (approve/reject, role, delete).
 * @param user - the user row to display.
 * @param onAction - runs an action and shows the resulting toast.
 */
function UserCard({ user, onAction }: { user: User; onAction: UserActionRunner }) {
  const isAdmin = user.role === Role.ADMIN;
  const isPending = user.status === UserStatus.PENDING;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden="true"
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-headline text-sm font-bold',
              isAdmin ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary'
            )}
          >
            {userInitials(user)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-headline text-base font-semibold">
              {user.name || 'Unnamed user'}
            </p>
            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
              <Mail className="h-3 w-3 shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Actions for ${user.name || user.email}`}>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Manage Status</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => onAction(() => updateUserStatus(user.id, UserStatus.APPROVED), 'User approved.')}>
              <CheckCircle2 className="mr-2 h-4 w-4 text-green-500" /> Approve
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAction(() => updateUserStatus(user.id, UserStatus.REJECTED), 'User rejected.')}>
              <XCircle className="mr-2 h-4 w-4 text-red-500" /> Reject
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Change Role</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => onAction(() => updateUserRole(user.id, isAdmin ? Role.USER : Role.ADMIN), 'Role updated.')}>
              {isAdmin ? <UserIcon className="mr-2 h-4 w-4" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
              Set as {isAdmin ? 'User' : 'Admin'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => onAction(() => deleteUser(user.id), 'User deleted.')}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Delete Account
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={isAdmin ? 'default' : 'secondary'}>
          {isAdmin ? 'Admin' : 'User'}
        </Badge>
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide',
            STATUS_STYLES[user.status] ?? 'border-border bg-muted text-muted-foreground'
          )}
        >
          {user.status}
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5" />
          Joined {format(new Date(user.createdAt), 'MMM d, yyyy')}
        </span>
        {isPending && (
          <Button
            size="sm"
            onClick={() => onAction(() => updateUserStatus(user.id, UserStatus.APPROVED), 'User approved.')}
          >
            Approve
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Responsive grid of user cards with an empty state.
 * @param users - users to render.
 * @param onAction - runs an action and shows the resulting toast.
 */
function UserCards({ users, onAction }: { users: User[]; onAction: UserActionRunner }) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        No users found.
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {users.map((user) => (
        <UserCard key={user.id} user={user} onAction={onAction} />
      ))}
    </div>
  );
}

export function UsersClient({ initialUsers }: { initialUsers: User[] | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const filteredUsers = useMemo(() => {
    const list = Array.isArray(initialUsers) ? initialUsers : [];
    return list.filter(user => 
      user.name?.toLowerCase().includes(search.toLowerCase()) ||
      user.email?.toLowerCase().includes(search.toLowerCase())
    );
  }, [initialUsers, search]);

  const pendingUsers = useMemo(() => filteredUsers.filter(u => u.status === 'PENDING'), [filteredUsers]);

  const handleAction = async (action: () => Promise<any>, successMsg: string) => {
    try {
      const res = await action();
      if (res.success) {
        toast({ title: 'Success', description: successMsg });
        router.refresh();
      } else {
        toast({ variant: 'destructive', title: 'Error', description: res.error });
      }
    } catch (e) {
      toast({ variant: 'destructive', title: 'Error', description: 'Action failed.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
        <Button onClick={() => setIsCreateDialogOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>

      <div className="w-full max-w-sm">
        <Input 
          placeholder="Search by name or email..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">
            All Users ({filteredUsers.length})
          </TabsTrigger>
          <TabsTrigger value="pending" className="relative">
            Pending Approval ({pendingUsers.length})
            {pendingUsers.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                {pendingUsers.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-4">
          <UserCards users={filteredUsers} onAction={handleAction} />
        </TabsContent>
        <TabsContent value="pending" className="mt-4">
          <UserCards users={pendingUsers} onAction={handleAction} />
        </TabsContent>
      </Tabs>

      <UserEditorDialog 
        isOpen={isCreateDialogOpen} 
        onOpenChange={setIsCreateDialogOpen} 
      />
    </div>
  );
}
