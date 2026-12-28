import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Role } from '@/lib/roles';
import { rejectCrossOriginRequest } from '@/lib/security/origin';

const FounderMessageSchema = z.object({
  value: z.string().max(20000, 'Message is too long'),
});

/**
 * `GET /api/settings/founder-message` — returns the founder's message setting.
 * Public read, no auth guard; falls back to `{ value: '' }` when unset.
 */
export async function GET() {
  try {
    const setting = await prisma.settings.findUnique({
      where: { key: 'founder-message' },
    });
    return NextResponse.json(setting || { value: '' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch setting' }, { status: 500 });
  }
}

/**
 * `POST /api/settings/founder-message` — saves the founder's message.
 *
 * Requires an authenticated ADMIN session; cross-origin requests are rejected
 * with 403 and the body is validated against FounderMessageSchema (max 20k chars).
 * @returns the upserted setting, or a 400/401/403/500 error.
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
    const parsed = FounderMessageSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid founder message', fields: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { value } = parsed.data;
    const updatedSetting = await prisma.settings.upsert({
      where: { key: 'founder-message' },
      update: { value },
      create: { key: 'founder-message', value },
    });
    return NextResponse.json(updatedSetting);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to save setting' }, { status: 500 });
  }
}
