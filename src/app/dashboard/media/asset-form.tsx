'use client';

import { useState } from 'react';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CldUploadButton } from 'next-cloudinary';
import { Images, Link2, Loader2, Upload } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isAllowedImageUrl } from '@/lib/image-url';
import Image from 'next/image';
import { Asset } from '@prisma/client';

const assetFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  alt: z.string().optional(),
});

type AssetFormData = z.infer<typeof assetFormSchema>;

/** Preset asset purposes; the value becomes the asset name (except "other"). */
const ASSET_TYPES = [
  { value: 'logo', label: 'Logo' },
  { value: 'heroImage', label: 'Hero image' },
  { value: 'founderImage', label: 'Founder photo' },
  { value: 'aboutSkylineImage', label: 'About header image' },
  { value: 'aboutWhyImage', label: 'About "Why choose us" image' },
  { value: 'servicesHeaderImage', label: 'Services header image' },
  { value: 'servicesSectionImage', label: 'Services section picture' },
  { value: 'testimonialAvatar', label: 'Testimonial avatar' },
  { value: 'blogCover', label: 'Blog cover' },
  { value: 'projectThumbnail', label: 'Project thumbnail' },
  { value: 'other', label: 'Other (custom name)' },
] as const;

type LibraryAsset = {
  publicId: string;
  url: string;
  name: string;
  width: number;
  height: number;
};

interface AssetFormProps {
  asset: Asset | null;
  onAssetCreated: (newAsset: Asset) => void;
  onAssetUpdated: (updatedAsset: Asset) => void;
}

/**
 * Create/edit form for a site asset: image source tab (upload via the signed
 * Cloudinary widget, paste an image link, or pick from the Cloudinary "NTC"
 * folder), an asset-type preset that fills the name, alt text and a preview.
 * Posts to `POST /api/assets` or `PUT /api/assets/:id`.
 */
export function AssetForm({ asset, onAssetCreated, onAssetUpdated }: AssetFormProps) {
  const [mode, setMode] = useState<'upload' | 'link' | 'library'>('upload');
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(asset?.url ?? null);
  const [linkValue, setLinkValue] = useState(asset?.url ?? '');
  const [libraryAssets, setLibraryAssets] = useState<LibraryAsset[] | null>(null);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [pickedFromLibrary, setPickedFromLibrary] = useState<LibraryAsset | null>(null);
  const [assetType, setAssetType] = useState<string>('other');
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const linkIsValid = isAllowedImageUrl(linkValue);
  const previewUrl =
    mode === 'link'
      ? linkIsValid
        ? linkValue.trim()
        : null
      : mode === 'library'
        ? (pickedFromLibrary?.url ?? null)
        : uploadedUrl;

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<AssetFormData>({
    resolver: zodResolver(assetFormSchema),
    defaultValues: {
      name: asset?.name || '',
      alt: asset?.alt || '',
    },
  });

  // Loads the Cloudinary "NTC" folder on demand (first time the tab is opened).
  const loadLibrary = async () => {
    setLibraryLoading(true);
    setLibraryError(null);
    try {
      const response = await fetch('/api/cloudinary/library');
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error || 'Could not load the Cloudinary library.');
      setLibraryAssets(body?.assets ?? []);
    } catch (error) {
      setLibraryError((error as Error).message);
    } finally {
      setLibraryLoading(false);
    }
  };

  const selectMode = (next: 'upload' | 'link' | 'library') => {
    setMode(next);
    if (next === 'library' && libraryAssets === null && !libraryLoading) {
      void loadLibrary();
    }
  };

  const handleTypeChange = (value: string) => {
    setAssetType(value);
    if (value !== 'other') setValue('name', value, { shouldValidate: true });
  };

  const handleLibraryPick = (item: LibraryAsset) => {
    setPickedFromLibrary(item);
    if (!getValues('name')?.trim()) setValue('name', item.name, { shouldValidate: true });
  };

  const handleUpload = (result: any) => {
    const secureUrl = result.info?.secure_url;
    if (!secureUrl) {
      setIsUploading(false);
      toast({ variant: 'destructive', title: 'Upload failed', description: 'Cloudinary did not return an image URL.' });
      return;
    }
    setUploadedUrl(secureUrl);
    setIsUploading(false);
    toast({ title: 'Image uploaded', description: 'The image is ready to save.' });
  };

  const handleUploadError = () => {
    setIsUploading(false);
    toast({ variant: 'destructive', title: 'Upload failed', description: 'Could not upload the image. Please try again.' });
  };

  const onSubmit: SubmitHandler<AssetFormData> = async (data) => {
    let imageUrl: string | null;
    if (mode === 'link') {
      if (!linkIsValid) {
        toast({
          variant: 'destructive',
          title: 'Invalid image link',
          description: 'Use a direct https link from Cloudinary, Unsplash, Placehold or Picsum.',
        });
        return;
      }
      imageUrl = linkValue.trim();
    } else if (mode === 'library') {
      imageUrl = pickedFromLibrary?.url ?? null;
    } else {
      imageUrl = uploadedUrl;
    }

    if (!imageUrl) {
      toast({ variant: 'destructive', title: 'Error', description: 'Choose or upload an image first.' });
      return;
    }

    const method = asset ? 'PUT' : 'POST';
    const url = asset ? `/api/assets/${asset.id}` : '/api/assets';
    const body = JSON.stringify({ ...data, url: imageUrl });

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body,
      });

      if (!response.ok) throw new Error(asset ? 'Failed to update asset' : 'Failed to create asset');

      const result = await response.json();

      if (asset) {
        onAssetUpdated(result);
      } else {
        onAssetCreated(result);
      }
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: (error as Error).message });
    }
  };

  const tabs: { id: 'upload' | 'link' | 'library'; label: string; icon: typeof Upload }[] = [
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'link', label: 'Link', icon: Link2 },
    { id: 'library', label: 'NTC folder', icon: Images },
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-4">
      <div className="space-y-2">
        <label htmlFor="asset-type" className="text-sm font-medium">
          Asset type
        </label>
        <select
          id="asset-type"
          value={assetType}
          onChange={(event) => handleTypeChange(event.target.value)}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {ASSET_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label htmlFor="name" className="text-sm font-medium">
          Name
        </label>
        <Input id="name" placeholder="e.g. logo or Westlands skyline" {...register('name')} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <label htmlFor="alt" className="text-sm font-medium">
          Alt text
        </label>
        <Input id="alt" placeholder="Describe the image for screen readers" {...register('alt')} />
        {errors.alt && <p className="text-xs text-destructive">{errors.alt.message}</p>}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Image</span>
          <div className="flex rounded-lg border border-border p-0.5" role="tablist" aria-label="Image source">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => selectMode(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  mode === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <tab.icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center">
          <div className="relative flex aspect-[4/3] w-full max-w-[220px] items-center justify-center overflow-hidden rounded-lg bg-background">
            {isUploading ? (
              <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
            ) : previewUrl ? (
              <Image
                src={previewUrl}
                alt="Selected asset preview"
                fill
                sizes="220px"
                className="object-cover"
              />
            ) : (
              <Upload className="h-10 w-10 text-muted-foreground" />
            )}
          </div>

          {mode === 'upload' && (
            <>
              <CldUploadButton
                options={{ sources: ['local', 'url', 'unsplash'], styles: { zIndex: 99999 } }}
                signatureEndpoint="/api/upload/signature"
                onSuccess={handleUpload}
                onUpload={() => setIsUploading(true)}
                onError={handleUploadError}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  isUploading && 'pointer-events-none opacity-60'
                )}
              >
                <Upload className="mr-2 h-4 w-4" />
                {isUploading ? 'Uploading…' : uploadedUrl ? 'Replace image' : 'Upload image'}
              </CldUploadButton>
              <p className="text-xs text-muted-foreground">PNG, JPG, WEBP or GIF, up to 5 MB.</p>
            </>
          )}

          {mode === 'link' && (
            <div className="w-full space-y-2 text-left">
              <label htmlFor="image-link" className="text-xs font-medium text-muted-foreground">
                Image URL
              </label>
              <Input
                id="image-link"
                type="url"
                inputMode="url"
                value={linkValue}
                onChange={(event) => setLinkValue(event.target.value)}
                placeholder="https://res.cloudinary.com/…/image.jpg"
                aria-invalid={linkValue.length > 0 && !linkIsValid}
              />
              <p
                className={cn(
                  'text-xs',
                  linkValue.length > 0 && !linkIsValid
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                )}
              >
                Paste a direct https image link (Cloudinary, Unsplash, Placehold or Picsum).
              </p>
            </div>
          )}

          {mode === 'library' && (
            <div className="w-full space-y-2 text-left">
              {libraryLoading && (
                <p className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading NTC folder…
                </p>
              )}
              {libraryError && (
                <p className="text-xs text-destructive">{libraryError}</p>
              )}
              {libraryAssets && libraryAssets.length === 0 && (
                <p className="text-xs text-muted-foreground">No images in the NTC folder.</p>
              )}
              {libraryAssets && libraryAssets.length > 0 && (
                <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1">
                  {libraryAssets.map((item) => (
                    <button
                      key={item.publicId}
                      type="button"
                      onClick={() => handleLibraryPick(item)}
                      aria-pressed={pickedFromLibrary?.publicId === item.publicId}
                      title={item.name}
                      className={cn(
                        'relative aspect-square overflow-hidden rounded-lg border bg-background transition-all',
                        pickedFromLibrary?.publicId === item.publicId
                          ? 'border-primary ring-2 ring-primary/40'
                          : 'border-border hover:border-primary/50'
                      )}
                    >
                      <Image
                        src={item.url}
                        alt={item.name}
                        fill
                        sizes="110px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
              {!libraryLoading && !libraryError && libraryAssets === null && (
                <p className="text-xs text-muted-foreground">Open this tab to load the NTC folder.</p>
              )}
              <p className="text-xs text-muted-foreground">
                Pick an existing image from the Cloudinary &ldquo;NTC&rdquo; folder.
              </p>
            </div>
          )}
        </div>
      </div>

      <Button type="submit" disabled={isSubmitting || isUploading} className="w-full">
        {(isSubmitting || isUploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {asset ? 'Update asset' : 'Create asset'}
      </Button>
    </form>
  );
}
