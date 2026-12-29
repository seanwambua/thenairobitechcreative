import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { getServerCloudinaryConfig, summariseCloudinaryError } from '@/lib/cloudinary';
import { cloudinaryLibraryName } from '@/lib/image-url';
import { describeError } from '@/lib/security/log';

/** Cloudinary asset folder shown in the media picker. */
const LIBRARY_FOLDER = 'NTC';
const MAX_RESULTS = 60;

/** One image from the Cloudinary library folder. */
type LibraryAsset = {
  publicId: string;
  url: string;
  name: string;
  width: number;
  height: number;
  format: string;
  createdAt: string | null;
};

/**
 * `GET /api/cloudinary/library` — lists image assets in the Cloudinary "NTC"
 * folder so the admin media library can add one without uploading again.
 *
 * Admin-only (401), 503 when Cloudinary is not configured, and failures are
 * mapped through `summariseCloudinaryError` so no credentials leak.
 * @returns `{ folder, assets }` with `publicId`, `secure_url`, derived name and dimensions.
 */
export async function GET() {
  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const config = getServerCloudinaryConfig();
  if (!config) {
    return NextResponse.json(
      { error: 'Image uploads are not configured yet.' },
      { status: 503 }
    );
  }

  try {
    cloudinary.config({
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
      secure: true,
    });

    const result = await cloudinary.api.resources_by_asset_folder(
      LIBRARY_FOLDER,
      { max_results: MAX_RESULTS, resource_type: 'image' }
    );

    const assets: LibraryAsset[] = (result.resources ?? []).map((resource: any) => ({
      publicId: resource.public_id,
      url: resource.secure_url,
      name: cloudinaryLibraryName(resource.public_id),
      width: resource.width,
      height: resource.height,
      format: resource.format,
      createdAt: resource.created_at ?? null,
    }));

    return NextResponse.json({ folder: LIBRARY_FOLDER, assets });
  } catch (error) {
    const summary = summariseCloudinaryError(error);
    console.error('[CLOUDINARY_LIBRARY_ERROR]:', describeError(error));
    return NextResponse.json({ error: summary.message }, { status: summary.status });
  }
}
