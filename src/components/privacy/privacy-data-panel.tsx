'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { Loader2, Download, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { exportData, deleteMyAccount } from '@/lib/actions/privacy';
import { PRIVACY_PATH, POLICY_VERSION_LABEL } from '@/lib/privacy';

interface PrivacyDataPanelProps {
  /** Optional label (usually the signed-in email) shown above the actions. */
  userEmail?: string | null;
}

/**
 * "Privacy & data" panel: download a copy of your data (access / portability)
 * or delete your account (erasure). Rendered for any signed-in user, both in
 * dashboard settings and on /privacy.
 */
export function PrivacyDataPanel({ userEmail }: PrivacyDataPanelProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isExporting, setIsExporting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [password, setPassword] = useState('');

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const result = await exportData();
      if (!result.success) {
        toast({
          variant: 'destructive',
          title: 'Download failed',
          description: result.error,
        });
        return;
      }

      const blob = new Blob([JSON.stringify(result.data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      toast({
        title: 'Download started',
        description: 'Your data export is being saved as a JSON file.',
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Download failed',
        description: 'An unexpected error occurred. Please try again.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const result = await deleteMyAccount({ password, confirmation });
      if (!result.success) {
        toast({
          variant: 'destructive',
          title: 'Deletion failed',
          description: result.error,
        });
        return;
      }

      toast({
        title: 'Account deleted',
        description: result.message,
      });
      setDialogOpen(false);
      setPassword('');
      setConfirmation('');
      await signOut({ redirect: false });
      router.push('/');
      router.refresh();
    } catch {
      toast({
        variant: 'destructive',
        title: 'Deletion failed',
        description: 'An unexpected error occurred. Please try again.',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const canConfirmDelete =
    confirmation.trim().toUpperCase() === 'DELETE' && password.length > 0 && !isDeleting;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Privacy &amp; data</h3>
        <p className="text-sm text-muted-foreground">
          Download a copy of the personal data we hold about you, or delete
          your account and its content. Read more in our{' '}
          <Link
            href={PRIVACY_PATH}
            className="underline underline-offset-4 hover:text-primary"
          >
            Privacy Policy
          </Link>{' '}
          ({POLICY_VERSION_LABEL}).
        </p>
        {userEmail ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Signed in as <span className="font-medium">{userEmail}</span>
          </p>
        ) : null}
      </div>

      <Separator />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-1">
          <p className="text-sm font-medium">Download my data</p>
          <p className="text-sm text-muted-foreground">
            JSON file with your profile, comments, likes, testimonials and
            feedback.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={handleExport}
            disabled={isExporting}
            className="mt-2"
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download my data
          </Button>
        </div>

        <div className="flex-1 space-y-1">
          <p className="text-sm font-medium">Delete my account</p>
          <p className="text-sm text-muted-foreground">
            Permanently removes your account, comments, likes, testimonials and
            feedback. This cannot be undone.
          </p>
          <AlertDialog
            open={dialogOpen}
            onOpenChange={(open) => {
              if (!isDeleting) {
                setDialogOpen(open);
                if (!open) {
                  setConfirmation('');
                  setPassword('');
                }
              }
            }}
          >
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="destructive"
                className="mt-2"
                disabled={isDeleting}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete my account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes your account together with your
                  comments, likes, testimonials and feedback. It cannot be
                  undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="privacy-delete-confirmation">
                    Type DELETE to confirm
                  </Label>
                  <Input
                    id="privacy-delete-confirmation"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    placeholder="DELETE"
                    autoComplete="off"
                    disabled={isDeleting}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="privacy-delete-password">
                    Your password
                  </Label>
                  <Input
                    id="privacy-delete-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="********"
                    autoComplete="current-password"
                    disabled={isDeleting}
                  />
                </div>
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={!canConfirmDelete}
                >
                  {isDeleting ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  Permanently delete
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
