import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { rejectCrossOriginRequest } from '@/lib/security/origin';
import { RATE_LIMITS, rateLimitRequest } from '@/lib/security/rate-limit';
import {
  getServerCloudinaryConfig,
  signCloudinaryParams,
  UPLOAD_FOLDER,
} from '@/lib/cloudinary';

/**
 * `POST /api/upload/signature` — returns a short-lived Cloudinary upload
 * signature for the admin-only browser upload widgets.
 *
 * Replaces the old unsigned `nairobi_techcreative` preset: the browser sends
 * `signature`, `timestamp` and `apiKey` (all non-secret) plus the signed
 * `folder`, so only signed-in admins can upload to the account. Cross-origin
 * requests are rejected with 403, the endpoint is rate-limited (20/min per IP)
 * and answers 503 when Cloudinary is not configured.
 */
export async function POST(request: Request) {
  const crossOrigin = rejectCrossOriginRequest(request);
  if (crossOrigin) return crossOrigin;

  const session = await auth();
  if (session?.user?.role !== Role.ADMIN) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const limit = rateLimitRequest(request, 'upload-signature', RATE_LIMITS.upload);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many uploads. Please try again shortly.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  const config = getServerCloudinaryConfig();
  if (!config) {
    return NextResponse.json(
      { error: 'Image uploads are not configured yet.' },
      { status: 503 }
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const params = { timestamp, folder: UPLOAD_FOLDER };
  const signature = signCloudinaryParams(params, config.apiSecret);

  return NextResponse.json({
    signature,
    timestamp,
    folder: UPLOAD_FOLDER,
    apiKey: config.apiKey,
    cloudName: config.cloudName,
  });
}
