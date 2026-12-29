'use client';
import { useMemo, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search } from 'lucide-react';
import { Asset } from '@prisma/client';
import { AssetList } from './asset-list';
import { AssetForm } from './asset-form';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';

/**
 * Site-assets page shell: header with asset count, search box, the asset
 * gallery and an add/edit sheet. Keeps the list in local state with functional
 * updates so concurrent create/delete/edit cannot clobber each other.
 */
export function MediaClient({ assets: initialAssets }: { assets: Asset[] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [query, setQuery] = useState('');
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const { toast } = useToast();

  const filteredAssets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (asset) =>
        asset.name.toLowerCase().includes(q) ||
        (asset.alt ?? '').toLowerCase().includes(q)
    );
  }, [assets, query]);

  const handleAssetCreated = (newAsset: Asset) => {
    setAssets((prev) => [newAsset, ...prev]);
    setIsSheetOpen(false);
    toast({ title: 'Asset created', description: `"${newAsset.name}" was added to the library.` });
  };

  const handleAssetUpdated = (updatedAsset: Asset) => {
    setAssets((prev) =>
      prev.map((asset) => (asset.id === updatedAsset.id ? updatedAsset : asset))
    );
    setEditingAsset(null);
    setIsSheetOpen(false);
    toast({ title: 'Asset updated', description: `"${updatedAsset.name}" was updated.` });
  };

  const handleAssetDeleted = async (assetId: number) => {
    try {
      const response = await fetch(`/api/assets/${assetId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete asset');
      setAssets((prev) => prev.filter((asset) => asset.id !== assetId));
      toast({ title: 'Asset deleted', description: 'The asset was removed from the library.' });
    } catch {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete asset.' });
    }
  };

  const openSheetForEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setIsSheetOpen(true);
  };

  const openSheetForNew = () => {
    setEditingAsset(null);
    setIsSheetOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-headline text-2xl font-bold tracking-tight sm:text-3xl">
            Site Assets
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {assets.length} image{assets.length === 1 ? '' : 's'} in the site library.
          </p>
        </div>
        <Button onClick={openSheetForNew} className="self-start sm:self-auto">
          <Plus className="mr-2 h-4 w-4" /> Add asset
        </Button>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or alt text…"
          aria-label="Search assets"
          className="pl-8"
        />
      </div>

      <AssetList assets={filteredAssets} onEdit={openSheetForEdit} onDelete={handleAssetDeleted} />

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-headline">
              {editingAsset ? 'Edit asset' : 'Add asset'}
            </SheetTitle>
          </SheetHeader>
          <AssetForm
            asset={editingAsset}
            onAssetCreated={handleAssetCreated}
            onAssetUpdated={handleAssetUpdated}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
