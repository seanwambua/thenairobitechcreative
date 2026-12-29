import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { rejectCrossOriginRequest } from '@/lib/security/origin';
import { isAllowedImageUrl } from '@/lib/image-url';
import { syncSettingFromAsset } from '@/lib/asset-settings';
import { revalidatePath } from 'next/cache';

// Define the context type to match Next.js expectations
type RouteContext = {
  params: Promise<{ id: string }>;
};

const AssetUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  url: z
    .string()
    .trim()
    .url('URL must be a valid URL')
    .refine(isAllowedImageUrl, 'Image URL must be an https link on an allowed host'),
  alt: z.string().optional().nullable(),
});

/**
 * `GET /api/assets/[id]` — fetches one media asset. Public read, no auth guard.
 * @param context - route context whose params carry the numeric asset id.
 * @returns the asset, or 400 (bad id) / 404 / 503 / 500.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    // 1. Await the params to satisfy the Promise constraint
    const { id: rawId } = await context.params;
    const id = parseInt(rawId, 10);

    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid Asset ID format' }, { status: 400 });
    }

    const asset = await prisma.asset.findUnique({ where: { id } });

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }

    return NextResponse.json(asset);
  } catch (error: any) {
    if (error.code === 'P2021') {
      return NextResponse.json({ error: 'Database infrastructure uninitialized' }, { status: 503 });
    }
    return NextResponse.json({ error: 'Failed to fetch asset' }, { status: 500 });
  }
}

/**
 * `PUT /api/assets/[id]` — replaces an asset's name, url and alt text.
 *
 * Requires an authenticated ADMIN session; cross-origin requests are rejected
 * with 403 and the body is validated against AssetUpdateSchema.
 * @returns the updated asset, or a 400/401/403/404/500 error.
 */
export async function PUT(request: NextRequest, context: RouteContext) {
  // Cookie-authenticated write: reject cross-origin requests (CSRF).
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id: rawId } = await context.params;
    const id = parseInt(rawId, 10);
    
    if (isNaN(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

    const parsed = AssetUpdateSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Name and URL are required', fields: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, alt, url } = parsed.data;

    const updatedAsset = await prisma.asset.update({
      where: { id },
      data: { name, alt: alt ?? null, url },
    });

    // Assets that mirror site settings (logo, heroImage, founderImage) update
    // the setting and revalidate the whole site so the change shows everywhere.
    const syncedKey = await syncSettingFromAsset(updatedAsset.name, updatedAsset.url);
    if (syncedKey) revalidatePath('/', 'layout');

    return NextResponse.json(updatedAsset);
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to update asset' }, { status: 500 });
  }
}

/**
 * `DELETE /api/assets/[id]` — removes a media asset record.
 *
 * Requires an authenticated ADMIN session; cross-origin requests are rejected
 * with 403.
 * @returns 204 on success, or a 400/401/403/404/500 error.
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  // Cookie-authenticated write: reject cross-origin requests (CSRF).
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id: rawId } = await context.params;
    const id = parseInt(rawId, 10);

    if (isNaN(id)) return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });

    await prisma.asset.delete({ where: { id } });
    
    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to delete asset' }, { status: 500 });
  }
}
