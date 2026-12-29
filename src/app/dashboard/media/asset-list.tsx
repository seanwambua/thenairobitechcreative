'use client';

import Image from 'next/image';
import { Asset } from '@prisma/client';
import { format } from 'date-fns';
import { useState } from 'react';
import { ImagePlus, Link2, Check, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface AssetListProps {
  assets: Asset[];
  onEdit: (asset: Asset) => void;
  onDelete: (assetId: number) => void;
}

/**
 * Site-assets gallery: one card per uploaded image with a 4:3 preview, name,
 * alt text, date and edit/delete actions (delete asks for confirmation first).
 * Shows a dashed empty state when there are no assets.
 */
export function AssetList({ assets, onEdit, onDelete }: AssetListProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const copyLink = async (asset: Asset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId((current) => (current === asset.id ? null : current)), 1500);
    } catch {
      /* clipboard unavailable — user can still copy from the edit form */
    }
  };

  if (assets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
        <ImagePlus className="h-8 w-8 text-muted-foreground" />
        <p className="font-headline text-base font-semibold">No assets yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Upload an image to add it to the site library.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {assets.map((asset) => (
        <article
          key={asset.id}
          className="group overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-colors hover:border-primary/40"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
            <Image
              src={asset.url}
              alt={asset.alt || asset.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="absolute right-2 top-2 flex gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
              <Button
                variant="secondary"
                size="icon"
                className="h-8 w-8"
                aria-label={`Copy link for ${asset.name}`}
                onClick={() => copyLink(asset)}
              >
                {copiedId === asset.id ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Link2 className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                variant="secondary"
                size="icon"
                className="h-8 w-8"
                aria-label={`Edit ${asset.name}`}
                onClick={() => onEdit(asset)}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    aria-label={`Delete ${asset.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete &ldquo;{asset.name}&rdquo;?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes the asset from the site library. This action
                      cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(asset.id)}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3 p-4">
            <div className="min-w-0">
              <h3 className="truncate font-headline text-sm font-semibold">
                {asset.name}
              </h3>
              <p className="truncate text-xs text-muted-foreground">
                {asset.alt || 'No alt text'}
              </p>
            </div>
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {format(new Date(asset.createdAt), 'MMM d, yyyy')}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}
