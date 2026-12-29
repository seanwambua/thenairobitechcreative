import { v2 as cloudinary } from 'cloudinary';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { rejectCrossOriginRequest } from '@/lib/security/origin';
import { RATE_LIMITS, rateLimitRequest } from '@/lib/security/rate-limit';
import { describeError } from '@/lib/security/log';
import {
  getServerCloudinaryConfig,
  summariseCloudinaryError,
  UPLOAD_FOLDER,
} from '@/lib/cloudinary';

// Only accept small image data-URLs; the endpoint is admin-only and uploads
// server-side, so no client-supplied signature or timestamp is trusted.
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const DATA_URL_PATTERN = /^data:image\/(png|jpe?g|webp|gif);base64,/i;

/**
 * `POST /api/upload` — uploads an admin-supplied image data URL to Cloudinary.
 *
 * Requires an authenticated ADMIN session; cross-origin requests are rejected
 * with 403, limited to 20 uploads/min per IP, and the payload must be a
 * PNG/JPEG/WEBP/GIF data URL of at most 5MB.
 * @returns `{ secure_url }` for the uploaded image, or a 400/401/403/413/429/500 error.
 */
export async function POST(request: Request) {
  // Cookie-authenticated write: reject cross-origin requests (CSRF).
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 20 uploads/min per IP (in-memory, per instance).
  const limit = rateLimitRequest(request, 'upload', RATE_LIMITS.upload);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many uploads. Please try again shortly.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  // Refuse oversized bodies before buffering/parsing them as JSON.
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 8 * 1024 * 1024) {
    return NextResponse.json({ error: 'Image too large (max 5MB)' }, { status: 413 });
  }

  let body: { file?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { file } = body;
  if (typeof file !== 'string' || !DATA_URL_PATTERN.test(file)) {
    return NextResponse.json(
      { error: 'Expected an image data URL in `file`' },
      { status: 400 }
    );
  }

  const base64 = file.slice(file.indexOf(',') + 1);
  const decodedSize = Math.floor((base64.length * 3) / 4);
  if (decodedSize > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: 'Image too large (max 5MB)' }, { status: 413 });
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

    const { secure_url } = await cloudinary.uploader.upload(file, {
      resource_type: 'image',
      folder: UPLOAD_FOLDER,
    });

    if (!secure_url) {
      throw new Error('Cloudinary response did not include a secure_url');
    }

    return NextResponse.json({ secure_url });
  } catch (error) {
    const summary = summariseCloudinaryError(error);
    console.error('[UPLOAD_ERROR]:', describeError(error));
    return NextResponse.json({ error: summary.message }, { status: summary.status });
  }
}
