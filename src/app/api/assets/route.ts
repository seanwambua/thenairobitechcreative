import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { rejectCrossOriginRequest } from '@/lib/security/origin';
import { isAllowedImageUrl } from '@/lib/image-url';
import { syncSettingFromAsset } from '@/lib/asset-settings';
import { revalidatePath } from 'next/cache';

const AssetInputSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  url: z
    .string()
    .trim()
    .url('URL must be a valid URL')
    .refine(isAllowedImageUrl, 'Image URL must be an https link on an allowed host'),
  alt: z.string().optional().nullable(),
});

/**
 * `GET /api/assets` — lists stored media assets. Public read, no auth guard.
 * @returns a JSON array of assets, or 500 on database failure.
 */
export async function GET() {
  try {
    const assets = await prisma.asset.findMany();
    return NextResponse.json(assets);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch assets' }, { status: 500 });
  }
}

/**
 * `POST /api/assets` — creates a media asset record.
 *
 * Requires an authenticated ADMIN session; cross-origin requests are rejected
 * with 403 and the body is validated against AssetInputSchema.
 * @returns the created asset (201), or a 400/401/403/500 error.
 */
export async function POST(request: Request) {
  // Cookie-authenticated write: reject cross-origin requests (CSRF).
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = AssetInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid asset data', fields: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, alt, url } = parsed.data;
    const newAsset = await prisma.asset.create({
      data: { name, alt: alt ?? null, url },
    });

    // Assets that mirror site settings (logo, heroImage, founderImage) update
    // the setting and revalidate the whole site so the change shows everywhere.
    const syncedKey = await syncSettingFromAsset(newAsset.name, newAsset.url);
    if (syncedKey) revalidatePath('/', 'layout');

    return NextResponse.json(newAsset, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create asset' }, { status: 500 });
  }
}
